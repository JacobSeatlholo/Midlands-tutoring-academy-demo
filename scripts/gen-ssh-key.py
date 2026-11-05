#!/usr/bin/env python3
"""Generate an Ed25519 SSH keypair in OpenSSH format (private + public).

Used to avoid depending on `ssh-keygen` (which isn't installed in the
sandbox). The keys are written in the standard OpenSSH format that
GitHub, Vercel and `git+ssh` understand.
"""
import base64
import os
import struct
import sys

from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives.serialization import (
    Encoding,
    NoEncryption,
    PrivateFormat,
    PublicFormat,
)


def ssh_pubkey_blob(public_key, comment):
    raw = public_key.public_bytes(Encoding.Raw, PublicFormat.Raw)
    key_type = b"ssh-ed25519"
    blob = struct.pack(">I", len(key_type)) + key_type
    blob += struct.pack(">I", len(raw)) + raw
    b64 = base64.b64encode(blob).decode("ascii")
    return f"ssh-ed25519 {b64} {comment}"


def main():
    key_path = "/home/z/.ssh/id_ed25519_mta"
    os.makedirs("/home/z/.ssh", mode=0o700, exist_ok=True)
    comment = "midlands-tutoring-academy-demo@business-hustle"

    priv = Ed25519PrivateKey.generate()

    priv_pem = priv.private_bytes(
        Encoding.PEM,
        PrivateFormat.OpenSSH,
        NoEncryption(),
    ).decode("ascii")
    # Ensure trailing newline
    if not priv_pem.endswith("\n"):
        priv_pem += "\n"
    with open(key_path, "w", opener=lambda p, fl: os.open(p, fl, 0o600)) as f:
        f.write(priv_pem)

    pub_str = ssh_pubkey_blob(priv.public_key(), comment)
    with open(key_path + ".pub", "w", opener=lambda p, fl: os.open(p, fl, 0o644)) as f:
        f.write(pub_str + "\n")

    print(f"✓ Generated Ed25519 SSH keypair:")
    print(f"  Private: {key_path}")
    print(f"  Public:  {key_path}.pub")
    print()
    print("--- PUBLIC KEY (paste this as a new deploy key on GitHub) ---")
    print(pub_str)
    print("---")


if __name__ == "__main__":
    sys.exit(main() or 0)
