const EventTicketing = artifacts.require("EventTicketing");
const truffleAssert = require('truffle-assertions');

contract("EventTicketing", accounts => {
  const [owner, organizer, buyer1, buyer2] = accounts;
  let inst;

  beforeEach(async () => {
    inst = await EventTicketing.new({ from: owner });
  });

  it("creates an event and lets users buy tickets", async () => {
    const now = Math.floor(Date.now() / 1000);
    const eventDate = now + 60 * 60; // 1 hour from now
    const price = web3.utils.toWei("0.01", "ether");
    const tx = await inst.createEvent("Conference A", eventDate, price, 2, { from: organizer });

    // eventId is 1
    const eventId = 1;
    // buyer1 buys
    const buyTx = await inst.buyTicket(eventId, "ipfs://ticket1", { from: buyer1, value: price });
    truffleAssert.eventEmitted(buyTx, "TicketPurchased", (ev) => {
      return ev.eventId.toNumber() === eventId && ev.buyer === buyer1;
    });

    // buyer2 buys
    const buyTx2 = await inst.buyTicket(eventId, "ipfs://ticket2", { from: buyer2, value: price });
    truffleAssert.eventEmitted(buyTx2, "TicketPurchased");

    // event sold out now; further buys should revert
    await truffleAssert.reverts(inst.buyTicket(eventId, "ipfs://ticket3", { from: buyer1, value: price }), "sold out");
  });

  it("supports listing and resale with platform fee", async () => {
    const now = Math.floor(Date.now() / 1000);
    const eventDate = now + 60 * 60;
    const price = web3.utils.toWei("0.01", "ether");
    await inst.createEvent("Concert", eventDate, price, 5, { from: organizer });

    // buyer1 buys
    await inst.buyTicket(1, "ipfs://t1", { from: buyer1, value: price });
    // tokenId = 1
    const tokenId = 1;

    // buyer1 lists the ticket
    await inst.listTicket(tokenId, price, { from: buyer1 });

    // buyer2 purchases from listing
    const beforeSellerPending = await inst.pendingWithdrawals(buyer1);
    const beforePlatform = await inst.pendingWithdrawals(owner);

    const buyFromListingTx = await inst.buyFromListing(tokenId, { from: buyer2, value: price });

    truffleAssert.eventEmitted(buyFromListingTx, "TicketSold", (ev) => {
      return ev.tokenId.toNumber() === tokenId && ev.buyer === buyer2;
    });

    // the new owner should be buyer2
    const newOwner = await inst.ownerOf(tokenId);
    assert.equal(newOwner, buyer2, "owner should change to buyer2");

    // platform fee should have been accumulated
    const ownerPending = (await inst.pendingWithdrawals(owner)).toString();
    assert(ownerPending !== "0", "platform should have pending fee");
  });

  it("lets organizers withdraw their earnings", async () => {
    const now = Math.floor(Date.now() / 1000);
    const eventDate = now + 60 * 60;
    const price = web3.utils.toWei("0.01", "ether");
    await inst.createEvent("Meetup", eventDate, price, 5, { from: organizer });

    // buyer1 buys
    await inst.buyTicket(1, "ipfs://t1", { from: buyer1, value: price });

    // organizer has pending withdrawal
    const pending = await inst.pendingWithdrawals(organizer);
    assert(pending.toString() === price, "organizer pending should equal price");

    // organizer withdraws
    const balBefore = web3.utils.toBN(await web3.eth.getBalance(organizer));
    const tx = await inst.withdrawPayments({ from: organizer, gasPrice: 0 });
    const balAfter = web3.utils.toBN(await web3.eth.getBalance(organizer));
    assert(balAfter.sub(balBefore).toString() === price, "organizer should receive funds");
  });
});
