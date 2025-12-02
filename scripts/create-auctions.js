const { ethers } = require('hardhat');

async function main() {
  // New contract address after deployment
  const contractAddress = '0xc1c6FD7970718C4Ae4315a124573f4279f7edbFA';

  console.log('Creating demo auctions on Obscura...\n');

  const [deployer] = await ethers.getSigners();
  console.log('Using account:', deployer.address);

  const PrivateAuction = await ethers.getContractAt('PrivateAuction', contractAddress);

  // Check version
  const version = await PrivateAuction.version();
  console.log('Contract version:', version);

  // Current auction count
  const currentCount = await PrivateAuction.auctionCount();
  console.log('Current auction count:', currentCount.toString());

  // Demo auctions with various reserve prices (in plain uint64 format)
  const auctions = [
    {
      name: 'CryptoPunk #7804',
      desc: 'One of the rarest CryptoPunks - Alien with pipe, cap and shades. Only 9 Alien punks exist.',
      ipfs: 'QmYDvPAXtiJg7s8JdRBSLWdgSphQdac8j1YuQNNxcGE1hg',
      duration: 7 * 24 * 60 * 60, // 7 days
      reserve: 500000 // 500,000 tokens
    },
    {
      name: 'Bored Ape #8817',
      desc: 'Golden Fur Bored Ape with Laser Eyes and Crown. Exceptionally rare trait combination.',
      ipfs: 'QmRRPWG96cmgTn2qSzjwr2qvfNEuhunv6FNeMFGa9bx6mQ',
      duration: 5 * 24 * 60 * 60, // 5 days
      reserve: 250000 // 250,000 tokens
    },
    {
      name: 'Rare Doodle #6914',
      desc: 'Rainbow colored Doodle with spaceship and alien friends. 1 of 1 custom artwork.',
      ipfs: 'QmPbxeGcXhYQQNgsC6a36dDyYUcHgMLnGKnF8pVFmGsvqi',
      duration: 3 * 24 * 60 * 60, // 3 days
      reserve: 100000 // 100,000 tokens
    },
    {
      name: 'Azuki #9605',
      desc: 'Red Bean Azuki with Spirit Flame and Ninja outfit. Highly sought after in the collection.',
      ipfs: 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
      duration: 10 * 24 * 60 * 60, // 10 days
      reserve: 150000 // 150,000 tokens
    },
    {
      name: 'Pudgy Penguin #6873',
      desc: 'Golden Crown Pudgy with diamond chain. One of the most iconic penguins.',
      ipfs: 'QmeSjSinHpPnmXmspMjwiXyN6zS4E9zccariGR3jxcaWtq',
      duration: 4 * 24 * 60 * 60, // 4 days
      reserve: 75000 // 75,000 tokens
    },
    {
      name: 'Clone X #11342',
      desc: 'RTFKT x Takashi Murakami Clone X with rare Dragon artifact and Murakami flower pattern.',
      ipfs: 'QmWwvQVXwFXkEnXsVy2VvajFsGYZ5oaZHVBDwmJhXhH9mT',
      duration: 6 * 24 * 60 * 60, // 6 days
      reserve: 200000 // 200,000 tokens
    },
    {
      name: 'Moonbird #2942',
      desc: 'Cosmic Moonbird with glowing eyes and starry feathers. Nested and legendary.',
      ipfs: 'QmPMc4tcBsMqLRs7RKDC9K6dVthbT8hUPN2k1d2EnnFRZd',
      duration: 8 * 24 * 60 * 60, // 8 days
      reserve: 180000 // 180,000 tokens
    },
    {
      name: 'World of Women #3912',
      desc: 'Queen WoW with golden crown and emerald eyes. Empowering digital art piece.',
      ipfs: 'QmTNBQDbggLZdKF1fRgWnXsnRikd52zL5ciNu769g9JoUP',
      duration: 5 * 24 * 60 * 60, // 5 days
      reserve: 90000 // 90,000 tokens
    },
    {
      name: 'Invisible Friends #1287',
      desc: 'Astronaut Invisible Friend floating in space. Limited animation series.',
      ipfs: 'QmUNLLsPACCz1vLxQVkXqqLX5R1X345qqfHbsf67hvA3Nn',
      duration: 7 * 24 * 60 * 60, // 7 days
      reserve: 120000 // 120,000 tokens
    },
    {
      name: 'Milady Maker #4521',
      desc: 'Rare Milady with angel wings and halo. Net art renaissance masterpiece.',
      ipfs: 'QmZcH4YvBVVRJtdn4RdbaqgspFU8gH6P9vomDpBVpAL3u4',
      duration: 4 * 24 * 60 * 60, // 4 days
      reserve: 60000 // 60,000 tokens
    }
  ];

  console.log(`\nCreating ${auctions.length} demo auctions...\n`);

  for (let i = 0; i < auctions.length; i++) {
    const a = auctions[i];
    const daysStr = (a.duration / 86400).toFixed(0);

    console.log(`[${i + 1}/${auctions.length}] Creating: ${a.name}`);
    console.log(`   Duration: ${daysStr} days | Reserve: ${a.reserve.toLocaleString()} tokens`);

    try {
      const tx = await PrivateAuction.createAuctionPlaintext(
        a.name,
        a.desc,
        a.ipfs,
        a.duration,
        a.reserve
      );

      console.log(`   Tx: ${tx.hash}`);
      const receipt = await tx.wait();
      console.log(`   Confirmed in block ${receipt.blockNumber}`);
      console.log('');
    } catch (error) {
      console.error(`   Error: ${error.message}`);
      console.log('');
    }
  }

  // Final count
  const finalCount = await PrivateAuction.auctionCount();
  console.log('='.repeat(60));
  console.log(`Total auctions created: ${finalCount.toString()}`);
  console.log('='.repeat(60));
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error('\nScript failed:');
    console.error(error);
    process.exit(1);
  });
