#!/usr/bin/env python3
"""Gera os arquivos versionados em assets/ a partir de src/, sem divergência.

Uso:
  python3 tools/build.py            # build da versão atual (lê assets/version.txt)
  python3 tools/build.py --bump     # incrementa versão em HTMLs e assets antes do build
"""
import argparse
import pathlib
import re
import shutil

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
ASSETS = ROOT / 'assets'
VERSION_FILE = ASSETS / 'version.txt'

MAP = {
    'core/rules.js': 'rules',
    'core/dice.js': 'dice',
    'core/initiative.js': 'initiative',
    'core/effects.js': 'effects',
    'compendium/loader.js': 'loader',
    'firebase/backend-local.js': 'backend-local',
    'firebase/backend-firebase.js': 'backend-firebase',
    'ui/util.js': 'util',
    'ui/md.js': 'md',
    'ui/auth.js': 'auth',
    'ui/hp-actions.js': 'hp-actions',
    'ui/pwa.js': 'pwa',
    'ui/base.css': 'base',
    'ui/pwa.css': 'pwa',
    'grimorio/main.js': 'grimorio',
    'grimorio/tabs.js': 'grimorio-tabs',
    'grimorio/grimorio.css': 'grimorio',
    'escudo/main.js': 'escudo',
    'escudo/tabs.js': 'escudo-tabs',
    'escudo/escudo.css': 'escudo',
}

IMPORT_RE = re.compile(r"(from\s+['\"])([^'\"]+)(['\"])")


def versao():
    return int(VERSION_FILE.read_text().strip()) if VERSION_FILE.exists() else 1


def alvo(rel, v):
    return f"{MAP[rel]}-v{v}{pathlib.Path(rel).suffix}"


def resolver(rel_import, de_rel):
    base = (SRC / de_rel).parent
    alvo_path = (base / rel_import).resolve()
    try:
        return str(alvo_path.relative_to(SRC.resolve()))
    except ValueError:
        return None


def build(v):
    ASSETS.mkdir(exist_ok=True)
    for rel, nome in MAP.items():
        texto = (SRC / rel).read_text(encoding='utf-8')
        if rel.endswith('.js'):
            def sub(m):
                destino = resolver(m.group(2), rel)
                if destino in MAP:
                    return f"{m.group(1)}./{alvo(destino, v)}{m.group(3)}"
                return m.group(0)
            texto = IMPORT_RE.sub(sub, texto)
        (ASSETS / alvo(rel, v)).write_text(texto, encoding='utf-8')
    VERSION_FILE.write_text(str(v))
    print(f'assets/ gerados na versão v{v} ({len(MAP)} arquivos)')


def bump():
    v = versao()
    antigo, novo = f'-v{v}.', f'-v{v + 1}.'
    antigo_ref, novo_ref = f'-v{v}"', f'-v{v + 1}"'
    for f in list(ROOT.glob('*.html')) + list(ASSETS.glob('*')):
        if not f.is_file() or f.name == 'version.txt':
            continue
        t = f.read_text(encoding='utf-8', errors='ignore')
        t2 = t.replace(antigo_ref, novo_ref).replace(antigo, novo)
        if t2 != t:
            f.write_text(t2, encoding='utf-8')
    for f in ASSETS.glob(f'*-v{v}.*'):
        novo_nome = f.name.replace(f'-v{v}.', f'-v{v + 1}.')
        shutil.move(str(f), str(ASSETS / novo_nome))
    VERSION_FILE.write_text(str(v + 1))
    print(f'versão incrementada: v{v} → v{v + 1}')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('--bump', action='store_true')
    a = p.parse_args()
    if a.bump:
        bump()
    build(versao())
