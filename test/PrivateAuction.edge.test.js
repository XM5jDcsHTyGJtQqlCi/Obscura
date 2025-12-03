const { expect } = require("chai");
const { ethers, fhevm } = require("hardhat");

describe("PrivateAuction - Edge Cases and Stress Tests", function () {
  let contract;
  let owner, seller, bidder1, bidder2, bidder3, bidder4, bidder5;

  const ONE_HOUR = 3600;
  const ONE_DAY = 86400;

  beforeEach(async function () {
    if (!fhevm.isMock) {
      throw new Error("This test must run in FHEVM mock environment");
    }

    await fhevm.initializeCLIApi();
    [owner, seller, bidder1, bidder2, bidder3, bidder4, bidder5] = await ethers.getSigners();

    const Factory = await ethers.getContractFactory("PrivateAuction");
    const deployed = await Factory.deploy();
    await deployed.waitForDeployment();
    contract = deployed;
  });

  describe("Edge Cases - Bid Values", function () {
    it("should handle zero bid amount", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(0n) // Zero bid
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted.handles[0],
        encrypted.inputProof
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.totalBids).to.equal(1);

      console.log("✅ Zero bid handled correctly");
    });

    it("should handle maximum uint64 bid amount", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      const maxUint64 = 18446744073709551615n; // 2^64 - 1

      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(maxUint64)
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted.handles[0],
        encrypted.inputProof
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.totalBids).to.equal(1);

      console.log("✅ Maximum uint64 bid handled correctly");
    });

    it("should handle bid equal to reserve price", async function () {
      const reservePrice = 100000;

      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        reservePrice
      );

      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(BigInt(reservePrice)) // Exact reserve price
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted.handles[0],
        encrypted.inputProof
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.totalBids).to.equal(1);

      console.log("✅ Bid equal to reserve price handled correctly");
    });

    it("should handle bid one less than reserve price", async function () {
      const reservePrice = 100000;

      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        reservePrice
      );

      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(BigInt(reservePrice - 1)) // One less than reserve
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted.handles[0],
        encrypted.inputProof
      );

      // Bid should be recorded but may not meet reserve
      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.totalBids).to.equal(1);

      console.log("✅ Bid below reserve price handled correctly");
    });
  });

  describe("Edge Cases - Auction Duration", function () {
    it("should handle minimum duration auction (1 hour)", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR, // Minimum duration
        100000
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      const duration = Number(auctionInfo.endTime - auctionInfo.startTime);
      expect(duration).to.equal(ONE_HOUR);

      console.log("✅ Minimum duration auction handled correctly");
    });

    it("should handle maximum duration auction (90 days)", async function () {
      const maxDuration = 90 * ONE_DAY;

      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        maxDuration, // Maximum duration
        100000
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      const duration = Number(auctionInfo.endTime - auctionInfo.startTime);
      expect(duration).to.equal(maxDuration);

      console.log("✅ Maximum duration auction handled correctly");
    });
  });

  describe("Edge Cases - Multiple Auctions", function () {
    it("should handle multiple concurrent auctions", async function () {
      const auctionCount = 5;

      for (let i = 0; i < auctionCount; i++) {
        await contract.connect(seller).createAuctionPlaintext(
          `Test NFT ${i + 1}`,
          `Description ${i + 1}`,
          `QmHash${i + 1}`,
          ONE_HOUR,
          100000 + i * 10000
        );
      }

      const count = await contract.auctionCount();
      expect(count).to.equal(auctionCount);

      // Verify each auction exists
      for (let i = 1; i <= auctionCount; i++) {
        const info = await contract.getAuctionInfo(i);
        expect(info.seller).to.equal(seller.address);
      }

      console.log(`✅ ${auctionCount} concurrent auctions handled correctly`);
    });

    it("should handle same bidder on multiple auctions", async function () {
      // Create 3 auctions
      for (let i = 0; i < 3; i++) {
        await contract.connect(seller).createAuctionPlaintext(
          `Test NFT ${i + 1}`,
          `Description`,
          `QmHash${i + 1}`,
          ONE_HOUR,
          100000
        );
      }

      // Same bidder bids on all auctions
      for (let auctionId = 1; auctionId <= 3; auctionId++) {
        const encrypted = await fhevm
          .createEncryptedInput(await contract.getAddress(), bidder1.address)
          .add64(150000n)
          .encrypt();

        await contract.connect(bidder1).placeBid(
          auctionId,
          encrypted.handles[0],
          encrypted.inputProof
        );
      }

      const userBids = await contract.getUserBids(bidder1.address);
      expect(userBids.length).to.equal(3);

      console.log("✅ Same bidder on multiple auctions handled correctly");
    });
  });

  describe("Edge Cases - String Lengths", function () {
    it("should handle empty item name", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "", // Empty name
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.itemName).to.equal("");

      console.log("✅ Empty item name handled correctly");
    });

    it("should handle empty description", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "", // Empty description
        "QmHash",
        ONE_HOUR,
        100000
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.itemDescription).to.equal("");

      console.log("✅ Empty description handled correctly");
    });

    it("should handle very long strings", async function () {
      const longName = "A".repeat(500);
      const longDesc = "B".repeat(1000);
      const longHash = "C".repeat(200);

      await contract.connect(seller).createAuctionPlaintext(
        longName,
        longDesc,
        longHash,
        ONE_HOUR,
        100000
      );

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.itemName).to.equal(longName);
      expect(auctionInfo.itemDescription).to.equal(longDesc);
      expect(auctionInfo.ipfsHash).to.equal(longHash);

      console.log("✅ Very long strings handled correctly");
    });
  });

  describe("Performance Tests", function () {
    it("should handle rapid auction creation", async function () {
      const startTime = Date.now();
      const auctionCount = 10;

      for (let i = 0; i < auctionCount; i++) {
        await contract.connect(seller).createAuctionPlaintext(
          `Test NFT ${i + 1}`,
          `Description ${i + 1}`,
          `QmHash${i + 1}`,
          ONE_HOUR,
          100000
        );
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      const count = await contract.auctionCount();
      expect(count).to.equal(auctionCount);

      console.log(`✅ ${auctionCount} auctions created in ${duration}ms`);
    });

    it("should handle rapid encrypted bidding", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      const startTime = Date.now();
      const bidders = [bidder1, bidder2, bidder3, bidder4, bidder5];

      for (let i = 0; i < bidders.length; i++) {
        const encrypted = await fhevm
          .createEncryptedInput(await contract.getAddress(), bidders[i].address)
          .add64(BigInt(150000 + i * 10000))
          .encrypt();

        await contract.connect(bidders[i]).placeBid(
          1,
          encrypted.handles[0],
          encrypted.inputProof
        );
      }

      const endTime = Date.now();
      const duration = endTime - startTime;

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.totalBids).to.equal(bidders.length);

      console.log(`✅ ${bidders.length} encrypted bids placed in ${duration}ms`);
    });

    it("should handle sequential auction operations efficiently", async function () {
      const startTime = Date.now();

      // Create auction
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      // Place bids
      for (let i = 0; i < 3; i++) {
        const bidder = [bidder1, bidder2, bidder3][i];
        const encrypted = await fhevm
          .createEncryptedInput(await contract.getAddress(), bidder.address)
          .add64(BigInt(150000 + i * 10000))
          .encrypt();

        await contract.connect(bidder).placeBid(
          1,
          encrypted.handles[0],
          encrypted.inputProof
        );
      }

      // End auction
      await ethers.provider.send("evm_increaseTime", [ONE_HOUR + 1]);
      await ethers.provider.send("evm_mine", []);
      await contract.connect(seller).endAuction(1);

      // Settle auction
      await contract.connect(seller).settleAuction(1);

      const endTime = Date.now();
      const duration = endTime - startTime;

      const auctionInfo = await contract.getAuctionInfo(1);
      expect(auctionInfo.state).to.equal(3); // Settled

      console.log(`✅ Full auction lifecycle completed in ${duration}ms`);
    });
  });

  describe("Access Control Edge Cases", function () {
    it("should not allow non-existent auction operations", async function () {
      await expect(
        contract.getAuctionInfo(999)
      ).to.not.be.reverted; // Returns empty data for non-existent auction

      const auctionInfo = await contract.getAuctionInfo(999);
      expect(auctionInfo.seller).to.equal(ethers.ZeroAddress);

      console.log("✅ Non-existent auction query handled correctly");
    });

    it("should not allow bidding on ended auction", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      // First valid bid
      const encrypted1 = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(150000n)
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted1.handles[0],
        encrypted1.inputProof
      );

      // End auction
      await ethers.provider.send("evm_increaseTime", [ONE_HOUR + 1]);
      await ethers.provider.send("evm_mine", []);
      await contract.connect(seller).endAuction(1);

      // Try to bid after ending
      const encrypted2 = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder2.address)
        .add64(200000n)
        .encrypt();

      await expect(
        contract.connect(bidder2).placeBid(
          1,
          encrypted2.handles[0],
          encrypted2.inputProof
        )
      ).to.be.revertedWith("auction not active");

      console.log("✅ Cannot bid on ended auction");
    });

    it("should not allow bidding on canceled auction", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      // Cancel auction (no bids yet)
      await contract.connect(seller).cancelAuction(1);

      // Try to bid after cancellation
      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(150000n)
        .encrypt();

      await expect(
        contract.connect(bidder1).placeBid(
          1,
          encrypted.handles[0],
          encrypted.inputProof
        )
      ).to.be.revertedWith("auction not active");

      console.log("✅ Cannot bid on canceled auction");
    });

    it("should not allow settling before ending", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(150000n)
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted.handles[0],
        encrypted.inputProof
      );

      await expect(
        contract.connect(seller).settleAuction(1)
      ).to.be.revertedWith("not ended");

      console.log("✅ Cannot settle before ending");
    });

    it("should not allow double settlement", async function () {
      await contract.connect(seller).createAuctionPlaintext(
        "Test NFT",
        "Description",
        "QmHash",
        ONE_HOUR,
        100000
      );

      const encrypted = await fhevm
        .createEncryptedInput(await contract.getAddress(), bidder1.address)
        .add64(150000n)
        .encrypt();

      await contract.connect(bidder1).placeBid(
        1,
        encrypted.handles[0],
        encrypted.inputProof
      );

      // End and settle
      await ethers.provider.send("evm_increaseTime", [ONE_HOUR + 1]);
      await ethers.provider.send("evm_mine", []);
      await contract.connect(seller).endAuction(1);
      await contract.connect(seller).settleAuction(1);

      // Try to settle again
      await expect(
        contract.connect(seller).settleAuction(1)
      ).to.be.revertedWith("not ended");

      console.log("✅ Cannot settle twice");
    });
  });
});
