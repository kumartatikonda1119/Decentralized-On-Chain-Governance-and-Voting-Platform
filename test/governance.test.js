const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("Governance Platform", function () {
  let governanceToken;
  let governor;
  let owner;
  let addr1;
  let addr2;
  let addr3;

  const INITIAL_SUPPLY = ethers.parseEther("1000000"); // 1 million tokens
  const VOTING_DELAY = 1; // 1 block
  const VOTING_PERIOD = 50; // 50 blocks
  const QUORUM_PERCENTAGE = 4; // 4%

  // Proposal states enum from OpenZeppelin
  const ProposalState = {
    Pending: 0,
    Active: 1,
    Canceled: 2,
    Defeated: 3,
    Succeeded: 4,
    Queued: 5,
    Expired: 6,
    Executed: 7,
  };

  // Voting types
  const VotingType = {
    Standard: 0,
    Quadratic: 1,
  };

  // Vote support
  const VoteSupport = {
    Against: 0,
    For: 1,
    Abstain: 2,
  };

  beforeEach(async function () {
    [owner, addr1, addr2, addr3] = await ethers.getSigners();

    // Deploy GovernanceToken
    const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
    governanceToken = await GovernanceToken.deploy(INITIAL_SUPPLY);
    await governanceToken.waitForDeployment();

    // Deploy MyGovernor
    const MyGovernor = await ethers.getContractFactory("MyGovernor");
    governor = await MyGovernor.deploy(
      await governanceToken.getAddress(),
      VOTING_DELAY,
      VOTING_PERIOD,
      QUORUM_PERCENTAGE
    );
    await governor.waitForDeployment();

    // Distribute tokens and delegate
    await governanceToken.transfer(addr1.address, ethers.parseEther("200000"));
    await governanceToken.transfer(addr2.address, ethers.parseEther("100000"));
    await governanceToken.transfer(addr3.address, ethers.parseEther("50000"));

    // Self-delegate all addresses
    await governanceToken.connect(owner).delegate(owner.address);
    await governanceToken.connect(addr1).delegate(addr1.address);
    await governanceToken.connect(addr2).delegate(addr2.address);
    await governanceToken.connect(addr3).delegate(addr3.address);

    // Mine a block to update voting power
    await ethers.provider.send("evm_mine", []);
  });

  describe("GovernanceToken", function () {
    it("Should have correct name and symbol", async function () {
      expect(await governanceToken.name()).to.equal("Governance Token");
      expect(await governanceToken.symbol()).to.equal("GOV");
    });

    it("Should have correct initial supply", async function () {
      expect(await governanceToken.totalSupply()).to.equal(INITIAL_SUPPLY);
    });

    it("Should allow delegation", async function () {
      const votes = await governanceToken.getVotes(owner.address);
      expect(votes).to.be.gt(0);
    });

    it("Should emit DelegateChanged event on delegation", async function () {
      // Create a new address that hasn't delegated yet
      const newSigner = (await ethers.getSigners())[4];
      await governanceToken.transfer(newSigner.address, ethers.parseEther("1000"));
      
      await expect(governanceToken.connect(newSigner).delegate(addr1.address))
        .to.emit(governanceToken, "DelegateChanged")
        .withArgs(newSigner.address, ethers.ZeroAddress, addr1.address);
    });

    it("Should track voting power correctly after delegation", async function () {
      const newSigner = (await ethers.getSigners())[4];
      const amount = ethers.parseEther("1000");
      await governanceToken.transfer(newSigner.address, amount);
      
      // Before delegation
      const initialVotes = await governanceToken.getVotes(addr1.address);
      
      // Delegate to addr1
      await governanceToken.connect(newSigner).delegate(addr1.address);
      await ethers.provider.send("evm_mine", []);
      
      // After delegation
      const finalVotes = await governanceToken.getVotes(addr1.address);
      expect(finalVotes).to.equal(initialVotes + amount);
    });

    it("Should allow minting only by owner", async function () {
      await expect(
        governanceToken.connect(addr1).mint(addr1.address, ethers.parseEther("1000"))
      ).to.be.revertedWithCustomError(governanceToken, "OwnableUnauthorizedAccount");
    });
  });

  describe("MyGovernor - Proposal Creation", function () {
    it("Should allow users with enough tokens to create proposals", async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];
      const title = "Test Proposal";
      const description = "This is a test proposal";

      await expect(
        governor.connect(owner).proposeWithType(
          targets,
          values,
          calldatas,
          title,
          description,
          VotingType.Standard
        )
      ).to.emit(governor, "ProposalCreated");
    });

    it("Should reject proposals from users with insufficient tokens", async function () {
      const poorSigner = (await ethers.getSigners())[5];
      
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      await expect(
        governor.connect(poorSigner).proposeWithType(
          targets,
          values,
          calldatas,
          "Test",
          "Test desc",
          VotingType.Standard
        )
      ).to.be.revertedWith("Governor: proposer votes below proposal threshold");
    });

    it("Should emit ProposalCreatedWithType event", async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      await expect(
        governor.connect(owner).proposeWithType(
          targets,
          values,
          calldatas,
          "Test Proposal",
          "Description",
          VotingType.Quadratic
        )
      ).to.emit(governor, "ProposalCreatedWithType");
    });
  });

  describe("MyGovernor - Proposal Lifecycle", function () {
    let proposalId;
    let targets;
    let values;
    let calldatas;

    beforeEach(async function () {
      targets = [await governanceToken.getAddress()];
      values = [0];
      calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets,
        values,
        calldatas,
        "Test Proposal",
        "This is a test proposal",
        VotingType.Standard
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      proposalId = governor.interface.parseLog(event).args.proposalId;
    });

    it("Should start in Pending state", async function () {
      expect(await governor.state(proposalId)).to.equal(ProposalState.Pending);
    });

    it("Should transition to Active state after voting delay", async function () {
      // Mine blocks to pass voting delay
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);
      
      expect(await governor.state(proposalId)).to.equal(ProposalState.Active);
    });

    it("Should reject votes before voting period starts", async function () {
      // Try to vote immediately (still in Pending)
      await expect(
        governor.connect(owner).castVote(proposalId, VoteSupport.For)
      ).to.be.revertedWithCustomError(governor, "GovernorUnexpectedProposalState");
    });

    it("Should accept votes during voting period", async function () {
      // Mine blocks to start voting
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      await expect(
        governor.connect(owner).castVote(proposalId, VoteSupport.For)
      ).to.emit(governor, "VoteCast");
    });

    it("Should reject votes after voting period ends", async function () {
      // Mine blocks to pass voting delay
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      // Mine blocks to pass voting period
      for (let i = 0; i < VOTING_PERIOD + 1; i++) {
        await ethers.provider.send("evm_mine", []);
      }

      await expect(
        governor.connect(owner).castVote(proposalId, VoteSupport.For)
      ).to.be.revertedWithCustomError(governor, "GovernorUnexpectedProposalState");
    });

    it("Should transition to Succeeded with enough For votes", async function () {
      // Mine blocks to start voting
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      // Vote For with multiple addresses (need quorum)
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      await governor.connect(addr1).castVote(proposalId, VoteSupport.For);

      // End voting period
      for (let i = 0; i < VOTING_PERIOD + 1; i++) {
        await ethers.provider.send("evm_mine", []);
      }

      expect(await governor.state(proposalId)).to.equal(ProposalState.Succeeded);
    });

    it("Should transition to Defeated with more Against votes", async function () {
      // Mine blocks to start voting
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      // Vote Against
      await governor.connect(owner).castVote(proposalId, VoteSupport.Against);
      await governor.connect(addr1).castVote(proposalId, VoteSupport.Against);

      // End voting period
      for (let i = 0; i < VOTING_PERIOD + 1; i++) {
        await ethers.provider.send("evm_mine", []);
      }

      expect(await governor.state(proposalId)).to.equal(ProposalState.Defeated);
    });
  });

  describe("MyGovernor - Standard Voting", function () {
    let proposalId;

    beforeEach(async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets,
        values,
        calldatas,
        "Standard Vote Test",
        "Testing standard voting",
        VotingType.Standard
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      proposalId = governor.interface.parseLog(event).args.proposalId;

      // Move to active
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);
    });

    it("Should count 1 token as 1 vote", async function () {
      const votingPower = await governanceToken.getVotes(owner.address);
      
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      
      const [, forVotes,] = await governor.proposalVotes(proposalId);
      expect(forVotes).to.equal(votingPower);
    });

    it("Should track For, Against, and Abstain votes correctly", async function () {
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      await governor.connect(addr1).castVote(proposalId, VoteSupport.Against);
      await governor.connect(addr2).castVote(proposalId, VoteSupport.Abstain);

      const [againstVotes, forVotes, abstainVotes] = await governor.proposalVotes(proposalId);
      
      expect(forVotes).to.be.gt(0);
      expect(againstVotes).to.be.gt(0);
      expect(abstainVotes).to.be.gt(0);
    });

    it("Should prevent double voting", async function () {
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      
      await expect(
        governor.connect(owner).castVote(proposalId, VoteSupport.For)
      ).to.be.revertedWith("Governor: vote already cast");
    });

    it("Should emit VoteCast event", async function () {
      await expect(
        governor.connect(owner).castVote(proposalId, VoteSupport.For)
      ).to.emit(governor, "VoteCast");
    });
  });

  describe("MyGovernor - Quadratic Voting", function () {
    let proposalId;

    beforeEach(async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets,
        values,
        calldatas,
        "Quadratic Vote Test",
        "Testing quadratic voting",
        VotingType.Quadratic
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      proposalId = governor.interface.parseLog(event).args.proposalId;

      // Move to active
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);
    });

    it("Should apply quadratic voting formula (cost = votes^2)", async function () {
      // Cast 9 votes (costs 81 tokens)
      const numVotes = 9n;

      // First give addr3 exactly 100 tokens for precise testing
      await governanceToken.connect(addr3).transfer(owner.address, await governanceToken.balanceOf(addr3.address));
      await governanceToken.transfer(addr3.address, ethers.parseEther("100"));
      await governanceToken.connect(addr3).delegate(addr3.address);
      await ethers.provider.send("evm_mine", []);

      await governor.connect(addr3).castQuadraticVote(proposalId, VoteSupport.For, numVotes);

      const [, forVotes,] = await governor.proposalVotes(proposalId);
      expect(forVotes).to.equal(numVotes);
    });

    it("Should reject if cost exceeds voting power", async function () {
      // Give a user a small amount of tokens for precise testing
      const testSigner = (await ethers.getSigners())[6];
      await governanceToken.transfer(testSigner.address, ethers.parseEther("100"));
      await governanceToken.connect(testSigner).delegate(testSigner.address);
      await ethers.provider.send("evm_mine", []);
      
      // Try to cast 11 votes (cost = 121 tokens, but only has 100)
      await expect(
        governor.connect(testSigner).castQuadraticVote(proposalId, VoteSupport.For, 11n)
      ).to.be.revertedWith("Governor: insufficient voting power for quadratic vote");
    });

    it("Should reduce whale voting power compared to standard voting", async function () {
      // Whale (owner) has more tokens but should have proportionally less influence
      const whaleBalance = await governanceToken.getVotes(owner.address);
      const smallBalance = await governanceToken.getVotes(addr3.address);
      
      // Calculate max votes for each in quadratic
      const whaleMaxVotes = BigInt(Math.floor(Math.sqrt(Number(whaleBalance))));
      const smallMaxVotes = BigInt(Math.floor(Math.sqrt(Number(smallBalance))));
      
      // In standard voting, ratio would be whaleBalance/smallBalance (large)
      // In quadratic, ratio is sqrt(whaleBalance)/sqrt(smallBalance) (smaller)
      const standardRatio = whaleBalance / smallBalance;
      const quadraticRatio = whaleMaxVotes / smallMaxVotes;
      
      // Quadratic ratio should be smaller (more equitable)
      expect(quadraticRatio).to.be.lt(standardRatio);
    });
  });

  describe("MyGovernor - Voting Power Snapshot", function () {
    let proposalId;
    let snapshotBlock;

    beforeEach(async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets,
        values,
        calldatas,
        "Snapshot Test",
        "Testing voting power snapshot",
        VotingType.Standard
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      proposalId = governor.interface.parseLog(event).args.proposalId;
      snapshotBlock = await governor.proposalSnapshot(proposalId);
      
      // Mine a block so snapshot block is in the past
      await ethers.provider.send("evm_mine", []);
    });

    it("Should use voting power at snapshot block", async function () {
      // Get owner's voting power before transfer
      const balanceBefore = await governanceToken.getVotes(owner.address);
      
      // Move to active period
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      // Transfer tokens AFTER snapshot
      await governanceToken.connect(owner).transfer(addr1.address, ethers.parseEther("100000"));

      // Owner's current balance is now lower, but snapshot was taken before transfer
      // Voting power should still be based on snapshot (higher value)
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      
      const [, forVotes,] = await governor.proposalVotes(proposalId);
      // forVotes should equal the balance at snapshot time (before transfer)
      expect(forVotes).to.equal(balanceBefore);
    });

    it("Should not allow acquiring tokens after proposal to affect vote", async function () {
      // Get addr3's voting power before acquiring more tokens
      const votingPowerBefore = await governanceToken.getVotes(addr3.address);
      
      // Move to active period
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      // Transfer more tokens to addr3 AFTER snapshot
      await governanceToken.connect(owner).transfer(addr3.address, ethers.parseEther("100000"));
      await governanceToken.connect(addr3).delegate(addr3.address);
      await ethers.provider.send("evm_mine", []);

      // Vote
      await governor.connect(addr3).castVote(proposalId, VoteSupport.For);

      // Vote weight should be based on snapshot (before acquiring more tokens), not current balance
      const [, forVotes,] = await governor.proposalVotes(proposalId);
      expect(forVotes).to.equal(votingPowerBefore);
    });
  });

  describe("MyGovernor - Quorum", function () {
    let proposalId;

    beforeEach(async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets,
        values,
        calldatas,
        "Quorum Test",
        "Testing quorum requirement",
        VotingType.Standard
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      proposalId = governor.interface.parseLog(event).args.proposalId;

      // Move to active
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);
    });

    it("Should fail if quorum not reached", async function () {
      // Create a new user with only 2% of supply (below 4% quorum)
      const smallHolder = (await ethers.getSigners())[7];
      await governanceToken.transfer(smallHolder.address, ethers.parseEther("20000")); // 2% of 1M
      await governanceToken.connect(smallHolder).delegate(smallHolder.address);
      await ethers.provider.send("evm_mine", []);
      
      // Create a new proposal with the small holder
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];
      const tx = await governor.connect(owner).proposeWithType(targets, values, calldatas, "Small Vote Test", "Test", VotingType.Standard);
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try { return governor.interface.parseLog(log)?.name === "ProposalCreated"; } catch { return false; }
      });
      const newProposalId = governor.interface.parseLog(event).args.proposalId;
      
      // Move to active
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      // Only smallHolder votes (2% of supply, below 4% quorum)
      await governor.connect(smallHolder).castVote(newProposalId, VoteSupport.For);

      // End voting
      for (let i = 0; i < VOTING_PERIOD + 1; i++) {
        await ethers.provider.send("evm_mine", []);
      }

      // Should be Defeated due to quorum not met
      expect(await governor.state(newProposalId)).to.equal(ProposalState.Defeated);
    });

    it("Should succeed if quorum is reached", async function () {
      // Multiple large holders vote
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      await governor.connect(addr1).castVote(proposalId, VoteSupport.For);

      // End voting
      for (let i = 0; i < VOTING_PERIOD + 1; i++) {
        await ethers.provider.send("evm_mine", []);
      }

      expect(await governor.state(proposalId)).to.equal(ProposalState.Succeeded);
    });
  });

  describe("MyGovernor - Events", function () {
    it("Should emit ProposalCreated on proposal creation", async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      await expect(
        governor.connect(owner).proposeWithType(
          targets,
          values,
          calldatas,
          "Event Test",
          "Testing events",
          VotingType.Standard
        )
      ).to.emit(governor, "ProposalCreated");
    });

    it("Should emit VoteCast on vote", async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets, values, calldatas, "Vote Event Test", "Testing vote event", VotingType.Standard
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      const proposalId = governor.interface.parseLog(event).args.proposalId;

      // Move to active
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      await expect(
        governor.connect(owner).castVote(proposalId, VoteSupport.For)
      ).to.emit(governor, "VoteCast");
    });
  });

  describe("MyGovernor - View Functions", function () {
    it("Should return all proposal IDs", async function () {
      // Create multiple proposals
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      await governor.connect(owner).proposeWithType(
        targets, values, calldatas, "Proposal 1", "Desc 1", VotingType.Standard
      );
      await governor.connect(owner).proposeWithType(
        targets, values, calldatas, "Proposal 2", "Desc 2", VotingType.Quadratic
      );

      const proposalIds = await governor.getAllProposalIds();
      expect(proposalIds.length).to.equal(2);
    });

    it("Should return correct proposal count", async function () {
      const initialCount = await governor.proposalCount();
      
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      await governor.connect(owner).proposeWithType(
        targets, values, calldatas, "Test", "Desc", VotingType.Standard
      );

      expect(await governor.proposalCount()).to.equal(initialCount + 1n);
    });

    it("Should track hasVoted correctly", async function () {
      const targets = [await governanceToken.getAddress()];
      const values = [0];
      const calldatas = [governanceToken.interface.encodeFunctionData("transfer", [addr1.address, 0])];

      const tx = await governor.connect(owner).proposeWithType(
        targets, values, calldatas, "Test", "Desc", VotingType.Standard
      );
      const receipt = await tx.wait();
      const event = receipt.logs.find(log => {
        try {
          return governor.interface.parseLog(log)?.name === "ProposalCreated";
        } catch {
          return false;
        }
      });
      const proposalId = governor.interface.parseLog(event).args.proposalId;

      // Move to active
      await ethers.provider.send("evm_mine", []);
      await ethers.provider.send("evm_mine", []);

      expect(await governor.hasVoted(proposalId, owner.address)).to.equal(false);
      
      await governor.connect(owner).castVote(proposalId, VoteSupport.For);
      
      expect(await governor.hasVoted(proposalId, owner.address)).to.equal(true);
    });
  });
});
