"""Extract regular files from an admitted GitHub archive inside an E2B microVM only."""
from pathlib import Path, PurePosixPath
import tarfile
import sys

archive = Path(sys.argv[1] if len(sys.argv) > 1 else '/tmp/repro-source.tar.gz')
destination = Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/repro-source')
destination.mkdir(mode=0o700, exist_ok=True)
total = 0
seen = set()
with tarfile.open(archive, 'r:gz') as tar:
    members = tar.getmembers()
    if len(members) > 1500:
        raise RuntimeError('too many archive entries')
    root = None
    for member in members:
        path = PurePosixPath(member.name)
        if path.is_absolute() or '..' in path.parts or '\\' in member.name or '\0' in member.name or not path.parts:
            raise RuntimeError('unsafe archive path')
        if root is None:
            root = path.parts[0]
        if path.parts[0] != root:
            raise RuntimeError('multiple archive roots')
        if member.issym() or member.islnk():
            continue  # Source symlinks are never materialized in the execution sandbox.
        if member.isdir():
            continue
        if not member.isfile() or member.size > 12_000_000 or member.size < 0:
            raise RuntimeError('unsupported archive entry')
        total += member.size
        if total > 20_000_000:
            raise RuntimeError('archive too large')
        relative = PurePosixPath(*path.parts[1:])
        if not relative.parts or str(relative) in seen:
            raise RuntimeError('duplicate archive path')
        seen.add(str(relative))
        output = destination.joinpath(*relative.parts)
        output.parent.mkdir(parents=True, exist_ok=True)
        source = tar.extractfile(member)
        if source is None:
            raise RuntimeError('missing archive content')
        with source, output.open('xb') as target:
            while True:
                chunk = source.read(65536)
                if not chunk:
                    break
                target.write(chunk)
        output.chmod(0o600)
print(f'EXTRACTED_FILES={len(seen)} SOURCE_BYTES={total}')
