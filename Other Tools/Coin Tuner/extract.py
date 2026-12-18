import re, json, sys
P = sys.argv[1]
txt = open(P).read()
parts = re.split(r'^--- !u!(\d+) &(-?\d+)[^\n]*\n', txt, flags=re.M)
objs = {parts[i+1]: (parts[i], parts[i+2]) for i in range(1, len(parts), 3)}
EASES = ['Linear','InSine','OutSine','InOutSine','InQuad','OutQuad','InOutQuad','InCubic','OutCubic','InOutCubic','InQuart','OutQuart','InOutQuart','InQuint','OutQuint','InOutQuint','InExpo','OutExpo','InOutExpo','InCirc','OutCirc','InOutCirc','InElastic','OutElastic','InOutElastic','InBack','OutBack','InOutBack','InBounce','OutBounce','InOutBounce']
EASE_FIELDS = {'spawnScaleEase','flyToCloudEase','bobEase','cashoutEase','vanishEase'}
CURVES = {'cloudRadiusByCount','gravityOverTime','vanishBrightnessCurve','vanishAlphaCurve'}
BOOLS = {'evenCloudSpread','simulateGravity','cashoutOnCloudArrival','cashoutClosestFirst','cashoutCenterFirst','singleRewardUntilCashout','vanishTowardTarget','targetIsMovingObject','orientRewardToMovement','orientCloudToTarget'}
KEEP = None  # filled from the page's field list: everything numeric/bool/ease/curve we simulate

def num(s):
    s = s.strip()
    try: return int(s)
    except ValueError: return float(s)

def parse_config(body):
    lines = body.split('\n')
    i = lines.index('  config:') + 1
    cfg, refs = {}, {}
    while i < len(lines) and lines[i].startswith('    '):
        l = lines[i]
        m = re.match(r'^    (\w+):\s*(.*)$', l)
        if not m: i += 1; continue
        k, v = m.group(1), m.group(2)
        if k == 'bursts':
            bursts, i = [], i + 1
            cur = None
            while i < len(lines) and re.match(r'^    [- ] ', lines[i]):
                bm = re.match(r'^    [- ] (\w+):\s*(.*)$', lines[i])
                if lines[i].startswith('    - '): cur = {}; bursts.append(cur)
                if bm and bm.group(1) in ('startTime','count','cycles','interval'): cur[bm.group(1)] = num(bm.group(2))
                i += 1
            cfg['bursts'] = bursts
            continue
        if k in CURVES:
            keys, i = [], i + 1
            cur = None
            while i < len(lines) and lines[i].startswith('      '):
                cm = re.match(r'^\s+-? ?(\w+):\s*(.*)$', lines[i])
                if cm:
                    ck, cv = cm.groups()
                    if ck == 'time': cur = [num(cv), 0, 0, 0]; keys.append(cur)
                    elif cur and ck == 'value': cur[1] = num(cv)
                    elif cur and ck == 'inSlope': cur[2] = num(cv) if cv not in ('Infinity','-Infinity') else 0
                    elif cur and ck == 'outSlope': cur[3] = num(cv) if cv not in ('Infinity','-Infinity') else 0
                i += 1
            cfg[k] = keys
            continue
        if v.startswith('{fileID:'):
            refs[k] = re.search(r'-?\d+', v).group(0)
        elif k in EASE_FIELDS:
            cfg[k] = EASES[int(v) - 1] if 1 <= int(v) <= len(EASES) else 'OutQuad'
        elif k == 'cloudShape':
            cfg[k] = 'Ring' if v.strip() == '1' else 'Circle'
        elif k in BOOLS:
            cfg[k] = v.strip() == '1'
        elif re.match(r'^-?[\d.]+(e-?\d+)?$', v.strip()):
            cfg[k] = num(v)
        else:
            cfg[k] = v.strip()
        i += 1
    return cfg, refs

# transforms: GameObject id -> transform, transform -> (pos, scale, father)
tr_of_go, tr = {}, {}
for fid, (t, b) in objs.items():
    if t == '4':
        go = re.search(r'm_GameObject: \{fileID: (-?\d+)', b).group(1)
        pos = re.search(r'm_LocalPosition: \{x: ([^,]+), y: ([^,]+)', b)
        sc = re.search(r'm_LocalScale: \{x: ([^,]+), y: ([^,]+)', b)
        fa = re.search(r'm_Father: \{fileID: (-?\d+)', b).group(1)
        tr_of_go[go] = fid
        tr[fid] = ((float(pos.group(1)), float(pos.group(2))), (float(sc.group(1)), float(sc.group(2))), fa)

def rel(transform_id, root_tr):
    # position of transform_id in root_tr's space (positions + scales; rotation ignored)
    chain, t = [], transform_id
    while t in tr and t != root_tr:
        chain.append(t); t = tr[t][2]
    if t != root_tr: return None
    x = y = 0.0
    for t in chain:  # child -> parent
        (px, py), _, fa = tr[t]
        x, y = x + px, y + py
        if fa in tr and fa != root_tr:
            sx, sy = tr[fa][1]
            x, y = x * sx, y * sy
    return [round(x, 3), round(y, 3)]

names = {fid: re.search(r'm_Name: (.*)', b).group(1) for fid, (t, b) in objs.items() if t == '1'}
out = []
for key, go in re.findall(r'- key: (\S+)\n(?:.*\n)?    rewardFlyPrefab: \{fileID: (-?\d+)', txt):
    for fid, (t, b) in objs.items():
        if t == '114' and f'm_GameObject: {{fileID: {go}}}' in b and '  config:' in b:
            cfg, refs = parse_config(b)
            root = tr_of_go[go]
            anchors = {}
            for a in ('spawnPoint', 'cloudCenter'):
                r = refs.get(a)
                if r and r != '0': anchors[a] = rel(r, root)
            out.append({'name': names[go], 'key': key, 'cfg': cfg,
                        'hasDest': refs.get('destinationParticleEffect', '0') != '0',
                        'hasDeath': refs.get('deathParticleEffect', '0') != '0',
                        'anchors': anchors})
json.dump(out, open(sys.argv[2], 'w'), indent=1)
for o in out:
    c = o['cfg']
    print(f"{o['name']:<22} {o['key']:<19} bursts={[(b['count'],b['cycles']) for b in c['bursts']]} r={c['cloudRadius']} stg={c['cashoutStagger']} fly={c['cashoutFlyMin']}-{c['cashoutFlyMax']} vanish={c['vanishTowardTarget']} single={c['singleRewardUntilCashout']} anchors={o['anchors']} dest={o['hasDest']} death={o['hasDeath']}")
