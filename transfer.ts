import {
  Connection,
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  sendAndConfirmTransaction,
  clusterApiUrl,
} from "@solana/web3.js";
import bs58 from "bs58";
import dotenv from "dotenv";

dotenv.config();

// Use your QuickNode endpoint here
const RPC_URL = process.env.SOLANA_RPC_URL!;

// Real sender wallet secret key in base58 format
// Example: exported from Phantom or another wallet
const SECRET_KEY = process.env.SENDER_SECRET_KEY!;

// Receiver wallet address
const TO_ADDRESS = process.env.TO_ADDRESS!;

async function main() {
  const connection = new Connection(RPC_URL, "confirmed");

  // Load real sender wallet
  const fromKeypair = Keypair.fromSecretKey(bs58.decode(SECRET_KEY));

  // Real receiver
  const toPubkey = new PublicKey(TO_ADDRESS);

  const minForNewSystemAccount =
  await connection.getMinimumBalanceForRentExemption(0);

  console.log("min rent-exempt for 0-byte account:", minForNewSystemAccount);

  const lamportsToSend = minForNewSystemAccount + 10_000;

  const tx = new Transaction().add(
    SystemProgram.transfer({
      fromPubkey: fromKeypair.publicKey,
      toPubkey,
      lamports: lamportsToSend,
    })
  );

  const signature = await sendAndConfirmTransaction(connection, tx, [fromKeypair]);

  console.log("From:", fromKeypair.publicKey.toBase58());
  console.log("To:", toPubkey.toBase58());
  console.log("Signature:", signature);
}

main().catch(console.error);