import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL,
} from "@solana/web3.js";
import bs58 from "bs58";
import dotenv from "dotenv";

dotenv.config();

const RPC_URL = process.env.SOLANA_RPC_URL!;
const SECRET_KEY = process.env.SENDER_SECRET_KEY!;
const TO_ADDRESS = process.env.TO_ADDRESS!;

async function main() {
  // 1) connection
  const connection = new Connection(RPC_URL, "confirmed");

  // 2) wallets
  const fromKeypair = Keypair.fromSecretKey(bs58.decode(SECRET_KEY));
  const toPubkey = new PublicKey(TO_ADDRESS);

  console.log("From:", fromKeypair.publicKey.toBase58());
  console.log("To  :", toPubkey.toBase58());

  // 3) balances before
  const fromBalanceBefore = await connection.getBalance(fromKeypair.publicKey);
  const toBalanceBefore = await connection.getBalance(toPubkey);

  console.log("Before transfer");
  console.log("from balance:", fromBalanceBefore, "lamports");
  console.log("to balance  :", toBalanceBefore, "lamports");
  console.log("from balance:", fromBalanceBefore / LAMPORTS_PER_SOL, "SOL");
  console.log("to balance  :", toBalanceBefore / LAMPORTS_PER_SOL, "SOL");

  // 4) amount
  const lamportsToSend = 10_000; // 0.00001 SOL
  console.log("Send amount :", lamportsToSend, "lamports");

  // 5) recent blockhash
  const { blockhash, lastValidBlockHeight } =
    await connection.getLatestBlockhash("confirmed");

  console.log("blockhash:", blockhash);
  console.log("lastValidBlockHeight:", lastValidBlockHeight);

  // 6) build transfer instruction
  const transferIx = SystemProgram.transfer({
    fromPubkey: fromKeypair.publicKey,
    toPubkey,
    lamports: lamportsToSend,
  });

  // 7) build legacy tx manually
  const tx = new Transaction();
  tx.feePayer = fromKeypair.publicKey;
  tx.recentBlockhash = blockhash;
  tx.add(transferIx);

  // 8) inspect message before signing
  const messageBytes = tx.serializeMessage();
  console.log("message bytes length:", messageBytes.length);

  // 9) sign manually
  tx.sign(fromKeypair);

  console.log(
    "signatures after sign:",
    tx.signatures.map((s) => ({
      publicKey: s.publicKey.toBase58(),
      hasSignature: s.signature !== null,
    }))
  );

  // 10) serialize signed tx into raw bytes
  const rawTx = tx.serialize();
  console.log("serialized tx length:", rawTx.length);

  // 11) optional simulation before sending
  const sim = await connection.simulateTransaction(tx);
  console.log("simulation err :", sim.value.err);
  console.log("simulation logs:", sim.value.logs);

  if (sim.value.err) {
    throw new Error("Simulation failed. Stop before real send.");
  }

  // 12) send raw bytes
  const signature = await connection.sendRawTransaction(rawTx, {
    skipPreflight: false,
    preflightCommitment: "confirmed",
  });

  console.log("signature:", signature);

  // 13) confirm manually
  const confirmation = await connection.confirmTransaction(
    {
      signature,
      blockhash,
      lastValidBlockHeight,
    },
    "confirmed"
  );

  console.log("confirmation:", confirmation);

  // 14) balances after
  const fromBalanceAfter = await connection.getBalance(fromKeypair.publicKey);
  const toBalanceAfter = await connection.getBalance(toPubkey);

  console.log("After transfer");
  console.log("from balance:", fromBalanceAfter, "lamports");
  console.log("to balance  :", toBalanceAfter, "lamports");
  console.log("from balance:", fromBalanceAfter / LAMPORTS_PER_SOL, "SOL");
  console.log("to balance  :", toBalanceAfter / LAMPORTS_PER_SOL, "SOL");

  // 15) fetch tx info
  const txInfo = await connection.getTransaction(signature, {
    commitment: "confirmed",
    maxSupportedTransactionVersion: 0,
  });

  console.log("fee:", txInfo?.meta?.fee);
  console.log("err:", txInfo?.meta?.err);
}

main().catch((err) => {
  console.error("ERROR:", err);
});