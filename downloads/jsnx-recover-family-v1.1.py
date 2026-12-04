#!/usr/bin/env python3
"""Independent JSNX encryption-envelope v1 recovery; requires Python 3 + cryptography.
No JSNXSheets application, spreadsheet libraries or network access are required at runtime.
Install cryptography beforehand in a suitable Python environment if unavailable.
"""
import argparse
import getpass
import hashlib
import struct
import sys
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

MAGIC = b'JSNXENC1'
HEADER = struct.Struct('<8sI16s12sQ')
ITERATIONS = 600_000
LIMIT = 512 * 1024 * 1024

def decrypt(data: bytes, password: str) -> bytes:
    if len(data) < HEADER.size + 16 or len(data) > LIMIT + HEADER.size + 16:
        raise ValueError('Invalid encrypted file size')
    magic, iterations, salt, nonce, size = HEADER.unpack_from(data)
    if magic != MAGIC or iterations != ITERATIONS or not (1 <= size <= LIMIT):
        raise ValueError('Invalid or unsupported JSNX encryption envelope')
    if len(data) != HEADER.size + size + 16:
        raise ValueError('Encrypted envelope length mismatch')
    if not password or len(password.encode('utf-16le')) > 8192:
        raise ValueError('Invalid password length')
    key = hashlib.pbkdf2_hmac('sha256', password.encode('utf-8'), salt, iterations, 32)
    clear = AESGCM(key).decrypt(nonce, data[HEADER.size:], data[:HEADER.size])
    if not clear.startswith(b'PK\x03\x04'):
        raise ValueError('Authenticated payload is not a ZIP archive')
    return clear

def main() -> int:
    parser = argparse.ArgumentParser(description='Recover the original unencrypted JSNX ZIP container. Password is requested privately.')
    parser.add_argument('source', type=Path, help='Encrypted JSNX family file (.jsnx, .jsnxs, .jsnxd)')
    parser.add_argument('output', type=Path, help='New output ZIP or JSNX file; cannot overwrite existing files')
    args = parser.parse_args()
    try:
        if args.source.stat().st_size > LIMIT + HEADER.size + 16:
            raise ValueError('Input exceeds encrypted JSNX size limit')
        if args.output.exists():
            raise ValueError('Output already exists; choose a new name')
        password = getpass.getpass('JSNX file password: ')
        data = args.source.read_bytes()
        clear = decrypt(data, password)
        # Authenticate before opening any destination. Exclusive creation avoids overwrites.
        with args.output.open('xb') as target:
            target.write(clear)
        print(f'Recovered {len(clear):,} bytes to {args.output}. This output is UNENCRYPTED. Extract with a standard ZIP utility.')
        return 0
    except InvalidTag:
        print('Incorrect password or damaged encrypted file. No output produced.', file=sys.stderr)
    except (ValueError, OSError, UnicodeError) as e:
        print(f'Recovery failed: {e}', file=sys.stderr)
    return 1

if __name__ == '__main__':
    sys.exit(main())
