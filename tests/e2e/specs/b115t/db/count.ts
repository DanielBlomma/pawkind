import { execFileSync } from "node:child_process";

const api = new URL("../../../../../services/api", import.meta.url).pathname;

// Sets the "sponsorship" count of one address (the bucket of app/rate_limit.py) to the full limit, or reads it.
const script = `
import hashlib, os, sys
from sqlalchemy import create_engine, text
from app import rate_limit
key = rate_limit.network(sys.argv[2])
bucket = hashlib.sha256(f"sponsorship\\n{key}".encode()).hexdigest()
with create_engine(os.environ["DATABASE_URL"]).begin() as c:
    if sys.argv[1] == "fill":
        full = rate_limit.LIMITS["sponsorship"].count * int(os.environ["RATE_LIMIT_FACTOR"])
        c.execute(text("INSERT INTO rate_limit_counts (id, bucket, hits, expires_at) VALUES"
                       " (gen_random_uuid(), :b, :h, now() + interval '1 hour') ON CONFLICT (bucket)"
                       " DO UPDATE SET hits = :h, expires_at = now() + interval '1 hour'"), {"b": bucket, "h": full})
    print(c.scalar(text("SELECT hits FROM rate_limit_counts WHERE bucket = :b"), {"b": bucket}))
`;

const run = (action: string, address: string) =>
  execFileSync("uv", ["run", "python", "-c", script, action, address], {
    cwd: api,
    env: { ...process.env, RATE_LIMIT_FACTOR: "1000" },
  })
    .toString()
    .trim();

/** The "sponsorship" count of this address becomes full: 30 × the e2e factor 1000. */
export const fillCount = (address: string) => Number(run("fill", address));

/** The "sponsorship" count of this address, or null when the API has no count for it. */
export const countOf = (address: string) => {
  const hits = run("read", address);
  return hits === "None" ? null : Number(hits);
};

const part = () => Math.floor(Math.random() * 65536).toString(16);
/** A new IPv6 test network (2001:db8::/32) for each call, so that the counts of two runs never meet. */
export const newAddress = () => `2001:db8:${part()}:${part()}::1`;
