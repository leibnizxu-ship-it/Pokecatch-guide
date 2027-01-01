"""Read public numerical settings without executing remote JavaScript."""
import hashlib, json, re, sys
from pathlib import Path
from subprocess import check_output

site = 'https://pokecatch-online.app/'
root = Path(__file__).resolve().parents[1]
def read(name, url):
    if len(sys.argv) > 1:
        arg = Path(sys.argv[1])
        base = arg.parent if arg.is_file() else arg
        for cand in (base / name, base / Path(url).name):
            if cand.is_file():
                return cand.read_bytes()
        raise FileNotFoundError(f'Missing {name} or {Path(url).name} in {base}')
    return check_output(['curl','--fail','--silent','--show-error','--max-time','45',url])

boot = read('boot.js', site+'boot.js').decode()
build = re.search(r'window.BUILD="(\w+)"', boot)[1]
key = re.search(r'/bundle/app\.([0-9a-f]+)\.js', boot)[1]
url = site+f'bundle/app.{key}.js'
raw = read('app.js', url)
digest = hashlib.sha256(raw).hexdigest()
if not digest.startswith(key):
    raise ValueError('Client digest mismatch')
s = raw.decode()
version = re.search(r'CHANGELOG=\[\{date:"([\d-]+)",title:"[^"]*?v([\d.]+)', s)
data = dict(version=version[2], date=version[1], build=build, source=url, sha256=digest)
config = s.split('.CONFIG={SAVE_KEY:', 1)[1].split('.TYPE_CHART=', 1)[0]
# Only take literal move/config properties. Never evaluate the client.
def extract_braced(text, marker, open_ch='{', close_ch='}'):
    idx = text.find(marker)
    if idx < 0:
        raise ValueError(f'Missing marker: {marker}')
    i = idx + len(marker) - 1
    if text[i] != open_ch:
        raise ValueError(f'Expected {open_ch} at {marker}')
    depth = 0
    in_str = None
    esc = False
    while i < len(text):
        ch = text[i]
        if in_str:
            if esc:
                esc = False
            elif ch == '\\':
                esc = True
            elif ch == in_str:
                in_str = None
        else:
            if ch in ('"', "'"):
                in_str = ch
            elif ch == open_ch:
                depth += 1
            elif ch == close_ch:
                depth -= 1
                if depth == 0:
                    return text[idx + len(marker) - 1 : i + 1]
        i += 1
    raise ValueError(f'Unclosed {open_ch}{close_ch} for {marker}')

def _normalize_nums(obj):
    if isinstance(obj, float) and obj.is_integer():
        return int(obj)
    if isinstance(obj, list):
        return [_normalize_nums(x) for x in obj]
    if isinstance(obj, dict):
        return {k: _normalize_nums(v) for k, v in obj.items()}
    return obj

def js_literal(text):
    out = []
    i = 0
    n = len(text)
    while i < n:
        ch = text[i]
        if ch in ('"', "'"):
            quote = ch
            j = i + 1
            buf = ['"']
            while j < n:
                c = text[j]
                if c == '\\' and j + 1 < n:
                    nxt = text[j + 1]
                    buf.append('"' if nxt == '"' else ('\'' if nxt == "'" else '\\' + nxt))
                    j += 2
                    continue
                if c == quote:
                    j += 1
                    break
                if c == '"':
                    buf.append('\\"')
                else:
                    buf.append(c)
                j += 1
            buf.append('"')
            out.append(''.join(buf))
            i = j
            continue
        if ch == '!' and i + 1 < n and text[i + 1] in ('0', '1') and (i + 2 == n or text[i + 2] in ',}] \t\r\n'):
            out.append('true' if text[i + 1] == '0' else 'false')
            i += 2
            continue
        if ch == '.' and (i == 0 or text[i - 1] in ':,[ \t\r\n-'):
            out.append('0.')
            i += 1
            continue
        if ch in '{,':
            out.append(ch)
            i += 1
            while i < n and text[i] in ' \t\r\n':
                i += 1
            m = re.match(r'([A-Za-z0-9_$-]+):', text[i:])
            if m and not text[i:].startswith(('true:', 'false:', 'null:')):
                out.append('"' + m.group(1) + '":')
                i += len(m.group(0))
            continue
        out.append(ch)
        i += 1
    return _normalize_nums(json.loads(''.join(out)))

def object_literal(text):
    return js_literal(text)

def numeric_object(body):
    return js_literal(body)

def scalar_config(name):
    m = re.search(r'(?:^|[,{])' + re.escape(name) + r':([.\deE+-]+(?:/[.\deE+-]+)?)(?=[,}]|$)', config)
    if not m:
        raise ValueError(f'Missing scalar config: {name}')
    val = m.group(1)
    if val.startswith('.'):
        val = '0' + val
    parts = val.split('/')
    if len(parts) > 1 and float(parts[1]) == 0:
        return float('inf')
    num = float(parts[0]) / (float(parts[1]) if len(parts) > 1 else 1)
    return int(num) if num.is_integer() else num

groups = {
    'combat': 'CAPTURE_BONUS CAPTURE_MAX LEGENDARY_CAPTURE_RATE SHINY_RATE SHINY_STAT_BONUS LEVEL_GAP CRIT_CHANCE CRIT_MULT HP_BOOST HP_LEVEL_MAX HP_LEVEL_SCALE OFFLINE_XP_MULT OFFLINE_ITEM_RATE BUFF_MIN BUFF_STACK',
    'SHINY_DEX': 'MAX STEPS',
    'PENSION': 'EGG_MIN HATCH_MIN SHINY_RATE SHINY_PARENT_RATE SHINY_BERRY_MULT SHINY_LOCK SHINY_CANDY_MULT DUPLICATE_CANDIES POINTS SUPPORT',
    'ROAMING': 'CATCH MIN_LEVEL STAY_MIN',
    'TOWER': 'LEVEL_START LEVEL_STEP LEVEL_MAX SIZE BP_FLOOR BP_BOSS BOSS_EVERY BOSS_LEVEL OVER_PT SHINY',
    'TASTES': 'MAX CAP LIKE0 DIS0',
    'CANDY_RUN': 'TEAM RANK_FROM RANK_EVERY OVER_AFTER CAMP SB_N SB_AT SB_EVERY SB_SLOW SB_SLOW_EVERY SB_DAY CURVE',
    'LEGEND_ZONE': 'COUNTER RAGE WILD',
    'ELITE': 'OVER FREEZE_MS LEGENDS BASE CHROMA',
    'MEGA_CHAPTER': 'GEM SHINY POWER HP EVENT PITY',
    'MEGA_RAID': 'PITY',
    'UNDERGROUND': 'TEAM PER_DAY PER_BOUGHT SLOT_BUY FLOORS LOOT_MULT LV0 STEP OVER CAMP GUARD_EVERY GUARD_MULT FLOOR_EXTRA DEEP_FROM DEEP_OVER DEEP2_FROM DEEP2_OVER FOE_RANKS EXTRA_FIGHTS WALL_MS WALL_SLOW WALL_FROM WALL_DEEP START_FLOORS START_BONUS GEODE_UP RANK_MAX RANK_STAT GEM_PRICE GEM_FUSE GEM_FUSE_MEGA GEM_FUSE_TOP OFFER_HOURS',
    'BLOC_BOSS': 'TEAM RIPOSTE_S HIT_S SPECIAL_S SPECIAL_X BOSS_S SPREAD_X LIKE BST HP_K TEAM_K BOSS_K',
    'WORLDBOSS': 'TEAM SHIELD_DAYS CAPTURE_H PER_DAY RUN_S REF RUN_EXP MIN_S MAX_S DPS SPREAD TYPE_BONUS CATCH',
    'RAID': 'MINE ALLIES CATCH PITY CATCH_LEVEL WEATHER_BOOST',
    'ONLINE_TRADE': 'LEVEL HOURS FEE QUEST SHINY_FEE',
    'HORDE': 'CHANCE SIZE HP RIPOSTE', 'SOULS': 'rate need', 'CELLS': 'rate need',
    'LEAGUE_TRAINERS': 'money moneyWon reward', 'GYM_TRAINERS': 'damage',
    'MARKET': 'TAX BUYS SHINY_BUYS', 'EVENT': 'ANNOUNCE_MIN OPEN_MIN',
}
for group, names in groups.items():
    chunk = config if group == 'combat' else extract_braced(config, ','+group+':{')[1:-1]
    data[group] = {}
    for name in names.split():
        val = re.search(r'(?:^|[,{])'+name+r':(\[[\de.,\[\]]+\]|\{[^{}]+\}|[\de./]+)(?=[,}]|$)', chunk)[1]
        if val.startswith('['):
            number = js_literal(val)
        elif val.startswith('{'):
            number = js_literal(val)
        else:
            parts = val.split('/')
            if len(parts)>1 and float(parts[1]) == 0:
                number = float('inf')
            else:
                number = float(parts[0]) / (float(parts[1]) if len(parts)>1 else 1)
                if number.is_integer():
                    number = int(number)
        data[group][name] = number
pen_raw = extract_braced(config, ',PENSION:{')
data['PENSION']['LEVELS'] = js_literal(extract_braced(pen_raw, 'LEVELS:[', '[', ']'))
data['PENSION']['SUPPORTS'] = js_literal(extract_braced(pen_raw, 'SUPPORTS:{'))
if ',WISH:{' in config:
    data['WISH'] = js_literal(extract_braced(config, ',WISH:{'))
ug_raw = extract_braced(config, ',UNDERGROUND:{')
ug_themes = numeric_object(extract_braced(ug_raw, 'THEMES:[', '[', ']'))
data['UNDERGROUND']['THEMES'] = [{'key': t['key'], 'types': t['types']} for t in ug_themes]
data['UNDERGROUND']['MEGA_STONES'] = numeric_object(extract_braced(ug_raw, 'MEGA_STONES:{'))
data['UNDERGROUND']['LOOT'] = js_literal(extract_braced(ug_raw, 'LOOT:{'))
if len(data['UNDERGROUND']['THEMES']) < 12:
    raise ValueError(f"Check UNDERGROUND themes: {len(data['UNDERGROUND']['THEMES'])}")
data['ARCEUS_FORM_STAT'] = scalar_config('ARCEUS_FORM_STAT')
data['ARCEUS_ALL_STAT'] = scalar_config('ARCEUS_ALL_STAT')
data['BASE_STATS'] = js_literal(extract_braced(config, ',BASE_STATS:{'))
data['MOVE_DATA'] = js_literal(extract_braced(config, ',MOVE_DATA:{'))
data['POWER_IF'] = js_literal(extract_braced(config, ',POWER_IF:{'))
data['POWER_HP'] = js_literal(extract_braced(config, ',POWER_HP:{'))
data['POWER_HP_MEAN'] = scalar_config('POWER_HP_MEAN')
data['MOVE_POWER_OVERRIDES'] = js_literal(extract_braced(config, ',MOVE_POWER_OVERRIDES:{'))
data['SIGNATURE_POWER'] = js_literal(extract_braced(config, ',SIGNATURE_POWER:{'))
data['casinoBets'] = [int(x) for x in re.findall(r'bet:(\d+)',config.split('CASINOS:[')[1].split('ONLINE_TRADE:')[0])]
data['berries'] = {name:float(value) for name,value in re.findall(r'"([a-z-]+-berry)":\{[^{}]+?mult:([.0-9]+)',config.split('BUFF_BERRIES:{')[1].split('UNDERGROUND:{')[0])}
dex = s.split('.POKEDEX=[',1)[1].split('.EVOLUTIONS=',1)[0]
flags = re.findall(r'\{id:(\d+),name:"[^"]+",key:.*?legendary:!(\d),mythical:!(\d)',dex)
if len(flags)!=721:
    raise ValueError(f'Check dex schema: {len(flags)}')
data['legend'] = [int(i) for i,l,m in flags if '0' in (l,m)]
data['mega'] = [int(i) for i in re.findall(r'id:(\d+),tag:',s.split('KALOS={megas:[')[1].split('],forms:')[0]) if 70000<=int(i)<90000]
if len(data['mega'])!=50:
    raise ValueError('Check Mega list')
evolutions = extract_braced(s, '.EVOLUTIONS={')[1:-1]
data['baby'] = [int(row.split(',',1)[0]) for row in dex.split('{id:')[1:] if 'baby:!0' in row]
data['evolves'] = {}
data['evoConds'] = {}
data['next'] = {}
evo_entries = re.findall(r'(\d+):\[(.+?)\](?=,\d+:\[|$)', evolutions)
for base, options in evo_entries:
    if int(base) <= 721 and int(base) not in (137,233):
        targets = list(map(int, re.findall(r'to:(\d+)', options)))
        if targets:
            data['next'][base] = min(targets)
    for m in re.finditer(r'\{to:(\d+),level:(\d+)(?:,([^}]+))?\}', options):
        target, level, extra = m.group(1), m.group(2), m.group(3) or ''
        if int(target)<=721 and int(base)<=721 and int(base) not in (137,233):
            data['evolves'][target] = [int(base),int(level)]
            w = re.search(r'weather:(\[[^\]]+\])', extra)
            if w:
                data['evoConds'].setdefault(target, {})['weather'] = json.loads(w[1])
            p = re.search(r'party:(\d+)', extra)
            if p:
                data['evoConds'].setdefault(target, {})['party'] = int(p[1])
for flip_id in re.findall(r'(\d+):!0', re.search(r'FLIP_EVOLUTIONS:\{([^}]+)\}', config)[1]):
    if int(flip_id) <= 721:
        data['evoConds'].setdefault(flip_id, {})['flip'] = True
for time_id, period in re.findall(r'(\d+):"([^"]+)"', re.search(r'TIME_EVOLUTIONS:\{([^}]+)\}', config)[1]):
    if int(time_id) <= 721:
        data['evoConds'].setdefault(time_id, {})['time'] = period
if len(data['evolves']) < 200:
    raise ValueError('Review evolution table')

moves = extract_braced(s, '.MOVES={')[1:-1]
power = {name:int(p) for name,p in re.findall(r'"?([\w-]+)"?:\{name:"[^"]*",type:"[^"]*",power:(\d+),',moves)}
multi = object_literal(re.search(r'MULTI_HIT:(\{[^{}]+\})',config)[1])
data['multi'] = {name:[hits,power[name]] for name,hits in multi.items() if name in power}
data['blocked'] = json.loads(re.search(r'MOVE_BLACKLIST:(\[[^\]]+\])',config)[1])
status = s.split('.STATUS=function()',1)[1]
effects = object_literal(re.search(r'const \w+=(\{ember:[^{}]+\})',status)[1])
signature = set(json.loads(re.search(r'new Set\((\["spore"[^\]]*\])',status)[1]))
data['effects'] = {k:[kind,min(chance,75 if k in signature or not power.get(k) else 30)] for k,(kind,chance) in effects.items()}
if len(data['effects']) < 70 or len(data['multi']) < 20:
    raise ValueError('Check move settings')
# Rates and tiers are derived from the best habitat weight, lineage and stat totals.
from functools import lru_cache

def get_stats(row, dex_id=None):
    values = re.search(r'stats:\{hp:(\d+),atk:(\d+),def:(\d+),spa:(\d+),spd:(\d+),spe:(\d+)\}', row)
    d = dict(zip(('hp','atk','def','spa','spd','spe'), map(int, values.groups())))
    if dex_id is not None and str(dex_id) in data['BASE_STATS']:
        d.update(data['BASE_STATS'][str(dex_id)])
    return sum(d.values())

rows = dex.split('{id:')[1:]
stats = {i:get_stats(row, i) for i,row in enumerate(rows,1)}
capture = {i:int(re.search(r'captureRate:(\d+)', row)[1]) for i,row in enumerate(rows,1)}
mega = {}
data["megaStats"] = {}
for row in s.split('KALOS={megas:[')[1].split('],forms:')[0].split('{base:')[1:]:
    key_id = re.search(r'id:(\d+),tag:',row)
    if key_id and int(key_id[1]) in data['mega']:
        data["megaStats"][key_id[1]] = {
            "b": list(numeric_object(row.split('stats:',1)[1].split('}',1)[0]+'}').values()),
            "t": json.loads(row.split('types:',1)[1].split(']',1)[0]+']')
        }
        mega[int(key_id[1])] = int(row.split(',')[0]), get_stats(row)
if len(mega)!=50:
    raise ValueError('Check Mega stats')
habitats = numeric_object(extract_braced(s, '.HABITATS={'))
minimum = numeric_object(re.search(r'TIER_MIN:(\{[^}]+\})',config)[1])
for base, bst in mega.values():
    minimum[str(base)] = max(minimum.get(str(base),0), 1 + int(bst >= 600))
parent = {233:137,474:233}
children = {}
for base, options in evo_entries:
    for target in map(int,re.findall(r'to:(\d+)',options)):
        if target<=721 and int(base)<=721 and int(base) not in (137,233):
            parent.setdefault(target,int(base))
            children.setdefault(int(base),[]).append(target)
def lineage(i):
    yield i
    while i in parent and parent[i] not in data['baby']:
        i = parent[i]
        yield i

best = {}
for key_name, habitat in habitats.items():
    base = habitat.get('base',{})
    for condition, patch in habitat.items():
        if condition=='lv' or condition.startswith('quest:'):
            continue
        weights = {**base,**patch}
        total = sum(weights.values())
        for num, w in weights.items():
            idx = int(num)
            if idx>1000:
                idx //= 100
            if w>0 and total>0 and 100*w/total > best.get(idx,(0,))[0]:
                best[idx] = (100*w/total, key_name, condition)

family = {}
for i in stats:
    root_id = list(lineage(i))[-1]
    family[root_id] = max(family.get(root_id,0),stats[i])

@lru_cache(None)
def tier(i):
    if i == 493:
        return 4
    if i in data['legend']:
        return 3
    if i in data['baby']:
        return min([int(capture[i]<=120)+int(capture[i]<=45)] + [tier(j) for j in children.get(i,[])])
    line = list(lineage(i))
    frequency = max(best.get(j,(0,))[0] for j in line)
    power = max(stats[i],family[line[-1]]-100)
    score = (frequency<15)+(frequency<5)+(power>=400)+(power>=500)
    return max(minimum.get(str(i),0), max(0,score-1) if score<3 else 2,
               max(1,min(2,tier(line[1]))) if len(line)>1 else 0)

data['tiers'] = {i:tier(i) for i in stats}
for mid,(base,bst) in mega.items():
    data['tiers'][mid] = 4 if tier(base)==3 else max(tier(base),1+int(bst>=600))
data['capture'] = [0]+list(capture.values())
data['mapCount'] = len(habitats)
# Keep one lead per species, without shipping the game's maps or encounter tables.
langkey = re.search(r'/bundle/lang-zh-Hans\.([0-9a-f]+)\.js',boot)[1]
lang = read('zh.js', site+f'bundle/lang-zh-Hans.{langkey}.js')
if not hashlib.sha256(lang).hexdigest().startswith(langkey):
    raise ValueError('Language digest mismatch')
names = dict(re.findall(r'"([^"]{1,90})":"([^"]{1,100})"',lang.decode()))
moves = lang.decode().split('},moves:{',1)[1].split('}',1)[0]
data['moveNames'] = dict(re.findall(r'"?([a-z0-9-]+)"?:"([^"]+)"', moves))
data['routes'] = {}
for i,(_,place,condition) in best.items():
    if i not in stats or i in data['legend']:
        continue
    label,_,zone = place.partition('|')
    region = {'gsc':'城都','rse':'丰缘','dppt':'神奥','bw':'合众','xy':'卡洛斯'}.get(zone.split(':')[0],'关都')
    label = label.removeprefix('k2:')
    data['routes'][i] = [region,names.get(label,label),condition]

out = root / 'model-data.js'
lines = [json.dumps(k)+': '+json.dumps(v,ensure_ascii=False) for k,v in data.items()]
out.write_text('// Generated by scripts/sync-models.py. Review formulas before changing the pinned build.\n'
               '(function(root) {\n  const data = {\n    '+',\n    '.join(lines)+'\n  };\n'
               '  if (typeof module !== "undefined") module.exports = data;\n'
               '  else root.POKECATCH_MODEL = data;\n})(globalThis);\n', encoding='utf-8')
print(data['version'], build, len(groups),len(data['effects']),len(data['multi']))
