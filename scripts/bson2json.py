import struct, json, sys
def parse_doc(b, i):
    size = struct.unpack_from('<i', b, i)[0]; end = i + size; i += 4; out = {}
    while i < end - 1:
        t = b[i]; i += 1
        j = b.index(b'\x00', i); name = b[i:j].decode('utf-8', 'replace'); i = j + 1
        if t == 0x01: v = struct.unpack_from('<d', b, i)[0]; i += 8
        elif t == 0x02:
            n = struct.unpack_from('<i', b, i)[0]; v = b[i+4:i+4+n-1].decode('utf-8', 'replace'); i += 4 + n
        elif t in (0x03, 0x04):
            v, i = parse_doc(b, i)
            if t == 0x04: v = [v[k] for k in sorted(v, key=int)]
        elif t == 0x05:
            n = struct.unpack_from('<i', b, i)[0]; v = '<bin %d>' % n; i += 5 + n
        elif t == 0x08: v = bool(b[i]); i += 1
        elif t == 0x0A: v = None
        elif t == 0x10: v = struct.unpack_from('<i', b, i)[0]; i += 4
        elif t == 0x12: v = struct.unpack_from('<q', b, i)[0]; i += 8
        elif t == 0x09: v = struct.unpack_from('<q', b, i)[0]; i += 8
        elif t == 0x07: v = b[i:i+12].hex(); i += 12
        else: raise ValueError('type %x at %d' % (t, i))
        out[name] = v
    return out, end
b = open(sys.argv[1], 'rb').read()
d, _ = parse_doc(b, 0)
json.dump(d, open(sys.argv[2], 'w'), indent=1)
