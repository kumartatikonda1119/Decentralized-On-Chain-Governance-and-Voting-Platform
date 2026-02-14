const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Starting deployment...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log(
    "Account balance:",
    (await ethers.provider.getBalance(deployer.address)).toString(),
  );

  // Deploy Governance Token
  console.log("\n1. Deploying GovernanceToken...");
  const initialSupply = ethers.parseEther("1000000"); // 1 million tokens
  const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
  const governanceToken = await GovernanceToken.deploy(initialSupply, {
    gasLimit: 8000000,
  });
  await governanceToken.waitForDeployment();
  const tokenAddress = await governanceToken.getAddress();
  console.log("GovernanceToken deployed to:", tokenAddress);

  // Self-delegate voting power
  console.log("\n2. Delegating voting power to deployer...");
  const delegateTx = await governanceToken.delegate(deployer.address, {
    gasLimit: 200000,
  });
  await delegateTx.wait();
  console.log("Delegated voting power to:", deployer.address);

  // Deploy Governor
  console.log("\n3. Deploying MyGovernor...");
  const votingDelay = 1; // 1 block delay before voting starts
  const votingPeriod = 50; // 50 blocks voting period (~10 minutes on local)
  const quorumPercentage = 4; // 4% quorum

  const MyGovernor = await ethers.getContractFactory("MyGovernor");
  const governor = await MyGovernor.deploy(
    tokenAddress,
    votingDelay,
    votingPeriod,
    quorumPercentage,
    { gasLimit: 8000000 },
  );
  await governor.waitForDeployment();
  const governorAddress = await governor.getAddress();
  console.log("MyGovernor deployed to:", governorAddress);

  // Log deployment summary
  console.log("\n========== Deployment Summary ==========");
  console.log("GovernanceToken:", tokenAddress);
  console.log("MyGovernor:", governorAddress);
  console.log("Voting Delay:", votingDelay, "blocks");
  console.log("Voting Period:", votingPeriod, "blocks");
  console.log("Quorum Percentage:", quorumPercentage, "%");
  console.log("=========================================\n");

  // Save deployment addresses
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    deployer: deployer.address,
    contracts: {
      GovernanceToken: tokenAddress,
      MyGovernor: governorAddress,
    },
    config: {
      votingDelay,
      votingPeriod,
      quorumPercentage,
      initialSupply: initialSupply.toString(),
    },
    timestamp: new Date().toISOString(),
  };

  // Save to deployments folder
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const filename = `deployment-${deploymentInfo.chainId}-${Date.now()}.json`;
  fs.writeFileSync(
    path.join(deploymentsDir, filename),
    JSON.stringify(deploymentInfo, null, 2),
  );
  console.log(`Deployment info saved to: deployments/${filename}`);

  // Also save latest deployment
  fs.writeFileSync(
    path.join(deploymentsDir, "latest.json"),
    JSON.stringify(deploymentInfo, null, 2),
  );
  console.log("Latest deployment info saved to: deployments/latest.json");

  // Generate frontend config
  const frontendConfig = {
    governanceTokenAddress: tokenAddress,
    governorAddress: governorAddress,
    chainId: deploymentInfo.chainId,
  };

  const frontendDir = path.join(__dirname, "..", "frontend");
  if (fs.existsSync(frontendDir)) {
    fs.writeFileSync(
      path.join(frontendDir, "contract-config.json"),
      JSON.stringify(frontendConfig, null, 2),
    );
    console.log("Frontend config saved to: frontend/contract-config.json");
  }

  return deploymentInfo;
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
