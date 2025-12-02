const { ethers } = require('hardhat');

async function main() {
  const contractAddress = '0xc1c6FD7970718C4Ae4315a124573f4279f7edbFA';

  const [deployer] = await ethers.getSigners();
  console.log('Using account:', deployer.address);

  const PrivateAuction = await ethers.getContractAt('PrivateAuction', contractAddress);

  const currentCount = await PrivateAuction.auctionCount();
  console.log('Current auction count:', currentCount.toString());

  // Remaining auctions
  const auctions = [
    {
      name: 'World of Women #3912',
      desc: 'Queen WoW with golden crown and emerald eyes. Empowering digital art piece.',
      ipfs: 'QmTNBQDbggLZdKF1fRgWnXsnRikd52zL5ciNu769g9JoUP',
      duration: 5 * 24 * 60 * 60,
      reserve: 90000
    },
    {
      name: 'Invisible Friends #1287',
      desc: 'Astronaut Invisible Friend floating in space. Limited animation series.',
      ipfs: 'QmUNLLsPACCz1vLxQVkXqqLX5R1X345qqfHbsf67hvA3Nn',
      duration: 7 * 24 * 60 * 60,
      reserve: 120000
    },
    {
      name: 'Milady Maker #4521',
      desc: 'Rare Milady with angel wings and halo. Net art renaissance masterpiece.',
      ipfs: 'QmZcH4YvBVVRJtdn4RdbaqgspFU8gH6P9vomDpBVpAL3u4',
      duration: 4 * 24 * 60 * 60,
      reserve: 60000
    }
  ];

  for (let i = 0; i < auctions.length; i++) {
    const a = auctions[i];
    console.log(`Creating: ${a.name}`);
    try {
      const tx = await PrivateAuction.createAuctionPlaintext(a.name, a.desc, a.ipfs, a.duration, a.reserve);
      console.log(`Tx: ${tx.hash}`);
      await tx.wait();
      console.log('Confirmed!\n');
    } catch (e) {
      console.log('Error:', e.message, '\n');
    }
  }

  const finalCount = await PrivateAuction.auctionCount();
  console.log('Final auction count:', finalCount.toString());
}

main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
