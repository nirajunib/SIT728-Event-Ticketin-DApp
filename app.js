let provider, signer, contract;
let EventTicketingArtifact;

async function loadContractArtifact() {
  try {
    const res = await fetch("./build/contracts/EventTicketing.json");
    EventTicketingArtifact = await res.json();
  } catch (err) {
    console.error("Failed to load contract artifact:", err);
    alert("Failed to load contract JSON. Make sure your DApp is served via a local server.");
  }
}

async function switchToGanache() {
  if (!window.ethereum) return alert("MetaMask not found!");

  try {
    await window.ethereum.request({
      method: "wallet_switchEthereumChain",
      params: [{ chainId: "0x539" }], // 1337 in hex
    });
  } catch (switchError) {
    if (switchError.code === 4902) {
      try {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [{
            chainId: "0x539",
            chainName: "Ganache Local",
            rpcUrls: ["http://127.0.0.1:8545"],
            nativeCurrency: { name: "Ethereum", symbol: "ETH", decimals: 18 },
          }]
        });
      } catch (addError) {
        console.error("Failed to add Ganache network:", addError);
      }
    } else {
      console.error("Failed to switch network:", switchError);
    }
  }
}

// Connect wallet and load contract
async function connectWallet() {
  if (!window.ethereum) return alert("Please install MetaMask!");

  provider = new ethers.providers.Web3Provider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  await switchToGanache();
  signer = provider.getSigner();

  const userAddress = await signer.getAddress();
  console.log("Connected account:", userAddress);
  document.getElementById("connectBtn").innerText = "Connected: " + userAddress.slice(0, 6) + "...";

  const network = await provider.getNetwork();
  console.log("Network:", network);

  if (!EventTicketingArtifact) await loadContractArtifact();
  const networkId = network.chainId.toString();

  if (!EventTicketingArtifact.networks[networkId]) {
    alert("Contract not deployed on this network: " + networkId);
    return;
  }

  const abi = EventTicketingArtifact.abi;
  const address = EventTicketingArtifact.networks[networkId].address;

  contract = new ethers.Contract(address, abi, signer);
  console.log("Contract loaded at:", address);

  await loadEvents();
  await loadMyTickets();
}

// Create event
async function createEvent() {
  const name = document.getElementById("eventName").value;
  const dateInput = document.getElementById("eventDate").value;
  const priceEth = document.getElementById("eventPrice").value;
  const cap = document.getElementById("eventCap").value;

  if (!name || !dateInput || !priceEth || !cap) return alert("Fill all fields!");

  const dateUnix = Math.floor(new Date(dateInput).getTime() / 1000);
  const priceWei = ethers.utils.parseEther(priceEth);

  try {
    const tx = await contract.createEvent(name, dateUnix, priceWei, cap);
    await tx.wait();
    alert("Event created!");
    await loadEvents();
  } catch (err) {
    console.error("createEvent error:", err);
    alert("Failed to create event");
  }
}

// Load events
async function loadEvents() {
  if (!contract) return;
  const div = document.getElementById("events");
  div.innerHTML = "";

  // let eventCount = (await contract._eventIds()).toNumber();
  let eventCount = (await contract.getEventCount()).toNumber(); // 
  for (let id = 1; id <= eventCount; id++) {
    const ev = await contract.events(id);
    if (!ev.exists) continue;

    div.innerHTML += `
      <div class="event-card">
        <h4>${ev.name} (${new Date(ev.date * 1000).toLocaleString()})</h4>
        <p>Price: ${ethers.utils.formatEther(ev.price)} ETH | Sold: ${ev.sold}/${ev.capacity}</p>
        <button onclick="buyTicket(${id}, '${ev.price}')">Buy</button>
      </div>
    `;
  }
}

// Buy ticket
async function buyTicket(eventId, priceWei) {
  try {
    const tokenURI = "ipfs://sit728-ticket-demo-site";
    const tx = await contract.buyTicket(eventId, tokenURI, { value: priceWei });
    await tx.wait();
    alert("Ticket purchased!");
    await loadEvents();
    await loadMyTickets();
  } catch (err) {
    console.error("buyTicket error:", err);
    alert("Failed to buy ticket");
  }
}

// Load my tickets
async function loadMyTickets() {
  if (!contract) return;
  const div = document.getElementById("myTickets");
  div.innerHTML = "";

  const addr = await signer.getAddress();
  const bal = await contract.balanceOf(addr);

  for (let i = 0; i < bal; i++) {
    const tokenId = await contract.tokenOfOwnerByIndex(addr, i);
    const evId = await contract.ticketEvent(tokenId);
    const ev = await contract.events(evId);

    div.innerHTML += `
      <div class="ticket-card">
        🎟️ Ticket #${tokenId} for <b>${ev.name}</b> (${new Date(ev.date * 1000).toLocaleString()})
      </div>
    `;
  }
}

// Attach buttons
document.getElementById("connectBtn").onclick = connectWallet;
document.getElementById("createEventBtn").onclick = createEvent;
