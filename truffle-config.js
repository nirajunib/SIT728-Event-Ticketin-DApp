module.exports = {
    networks: {
      development: {
        host: "127.0.0.1",
        port: 8545,
        network_id: "1337"
      }
    },
    compilers: {
      solc: {
        version: "0.8.19", // choose a 0.8.x version installed by truffle
        settings: {
          optimizer: { enabled: true, runs: 200 }
        //   evmVersion: "paris"
        }
      }
    }
  };
  