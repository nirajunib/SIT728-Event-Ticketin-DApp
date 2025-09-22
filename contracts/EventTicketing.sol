// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

contract EventTicketing is ERC721, ERC721Enumerable, ERC721URIStorage, Ownable, ReentrancyGuard {
    using Counters for Counters.Counter;
    Counters.Counter private _tokenIds;
    Counters.Counter private _eventIds;

    uint256 public constant FEE_DENOM = 10000;
    uint256 public platformFeeBasis = 250; // 2.5%

    struct EventStruct {
        uint256 id;
        string name;
        uint256 date;
        uint256 price;
        uint256 capacity;
        uint256 sold;
        address organizer;
        bool exists;
    }

    mapping(uint256 => EventStruct) public events;
    mapping(uint256 => uint256) public ticketEvent;
    mapping(uint256 => uint256) public listingPrice;
    mapping(address => uint256) public pendingWithdrawals;

    event EventCreated(uint256 indexed eventId, string name, address indexed organizer, uint256 date, uint256 price, uint256 capacity);
    event TicketPurchased(uint256 indexed eventId, uint256 indexed tokenId, address indexed buyer, uint256 price);
    event TicketListed(uint256 indexed tokenId, address indexed seller, uint256 price);
    event TicketUnlisted(uint256 indexed tokenId, address indexed seller);
    event TicketSold(uint256 indexed tokenId, address indexed seller, address indexed buyer, uint256 price);
    event Withdrawal(address indexed user, uint256 amount);
    event PlatformFeeChanged(uint256 newBasisPoints);

    constructor() ERC721("EventTicket", "ETIX") {}

    function createEvent(
        string memory name,
        uint256 date,
        uint256 price,
        uint256 capacity
    ) external returns (uint256) {
        require(date > block.timestamp, "date must be in future");
        require(price > 0, "price > 0");
        require(capacity > 0, "capacity > 0");

        _eventIds.increment();
        uint256 id = _eventIds.current();

        events[id] = EventStruct(id, name, date, price, capacity, 0, msg.sender, true);

        emit EventCreated(id, name, msg.sender, date, price, capacity);
        return id;
    }

    function getEventCount() external view returns (uint256) {
        return _eventIds.current();
    }

    function buyTicket(uint256 eventId, string memory _tokenURI) external payable nonReentrant returns (uint256) {
        require(events[eventId].exists, "event not exist");
        EventStruct storage ev = events[eventId];
        require(block.timestamp <= ev.date, "event passed");
        require(ev.sold < ev.capacity, "sold out");
        require(msg.value == ev.price, "wrong amount");

        ev.sold++;

        _tokenIds.increment();
        uint256 tokenId = _tokenIds.current();

        _safeMint(msg.sender, tokenId);
        _setTokenURI(tokenId, _tokenURI);

        ticketEvent[tokenId] = eventId;
        pendingWithdrawals[ev.organizer] += msg.value;

        emit TicketPurchased(eventId, tokenId, msg.sender, msg.value);
        return tokenId;
    }

    function withdrawPayments() external nonReentrant {
        uint256 amount = pendingWithdrawals[msg.sender];
        require(amount > 0, "no funds");
        pendingWithdrawals[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "transfer failed");
        emit Withdrawal(msg.sender, amount);
    }

    function listTicket(uint256 tokenId, uint256 price) external {
        require(ownerOf(tokenId) == msg.sender, "not owner");
        require(price > 0, "price > 0");
        listingPrice[tokenId] = price;
        emit TicketListed(tokenId, msg.sender, price);
    }

    function unlistTicket(uint256 tokenId) external {
        require(ownerOf(tokenId) == msg.sender, "not owner");
        require(listingPrice[tokenId] != 0, "not listed");
        delete listingPrice[tokenId];
        emit TicketUnlisted(tokenId, msg.sender);
    }

    function buyFromListing(uint256 tokenId) external payable nonReentrant {
        uint256 price = listingPrice[tokenId];
        require(price != 0, "not listed");
        require(msg.value == price, "wrong amount");
        address seller = ownerOf(tokenId);
        require(seller != msg.sender, "cannot buy own");

        uint256 fee = (msg.value * platformFeeBasis) / FEE_DENOM;
        uint256 sellerProceeds = msg.value - fee;

        _transfer(seller, msg.sender, tokenId);
        delete listingPrice[tokenId];

        pendingWithdrawals[seller] += sellerProceeds;
        pendingWithdrawals[owner()] += fee;

        emit TicketSold(tokenId, seller, msg.sender, msg.value);
    }

    function setPlatformFee(uint256 basisPoints) external onlyOwner {
        require(basisPoints <= 2000, "max 20%");
        platformFeeBasis = basisPoints;
        emit PlatformFeeChanged(basisPoints);
    }

    receive() external payable {}

    function supportsInterface(bytes4 interfaceId)
        public
        view
        virtual
        override(ERC721, ERC721Enumerable, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    function _beforeTokenTransfer(address from, address to, uint256 tokenId, uint256 batchSize)
        internal
        virtual
        override(ERC721, ERC721Enumerable)
    {
        super._beforeTokenTransfer(from, to, tokenId, batchSize);
    }

    function _burn(uint256 tokenId) internal virtual override(ERC721, ERC721URIStorage) {
        super._burn(tokenId);
    }

    function tokenURI(uint256 tokenId)
        public
        view
        virtual
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }
}
