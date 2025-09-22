const EventTicketing = artifacts.require("EventTicketing");

module.exports = async function (deployer, network, accounts) {
  await deployer.deploy(EventTicketing);
  const instance = await EventTicketing.deployed();
};
