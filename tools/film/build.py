#!/usr/bin/env python3
"""film 의 C++ 하나를 이미 지은 앱의 부품과 묶는다: 그 앱의 CMake 빌드 폴더에서 컴파일 · 링크 명령을 읽어, main 이 든 파일만 바꿔 끼운다.
  build.py <film.cpp> <빌드 폴더> <타깃> <바꿀 파일> <나올 파일> [-I폴더 ...] [--also 타깃]     --also = 헤더 자리를 더 가져올 타깃
무엇을 어디에 묶는지는 README.md 의 표."""
import os, re, subprocess, sys

args = sys.argv[1:]
also = args.pop(args.index('--also') + 1) if '--also' in args else None
args = [a for a in args if a != '--also']
if len(args) < 5: sys.exit(__doc__)
source, build, target, main, out = [os.path.abspath(a) if i in (0, 1, 4) else a for i, a in enumerate(args[:5])]


def flags(name):
    found = dict(re.findall(r'^CXX_(\w+) = (.*)$', open(f'{build}/CMakeFiles/{name}.dir/flags.make').read(), re.M))
    return found['DEFINES'], found['INCLUDES'], found['FLAGS']


defines, includes, options = flags(target)
if also: includes += ' ' + flags(also)[1]
link = open(f'{build}/CMakeFiles/{target}.dir/link.txt').read()
old = f'CMakeFiles/{target}.dir/{main}.o'
if old not in link: sys.exit(f'{target} 의 link.txt 에 {old} 가 없다')
subprocess.run(f"c++ {defines} {includes} {' '.join(args[5:])} {options} -w -o '{out}.o' -c '{source}'", shell=True, cwd=build, check=True)
subprocess.run(re.sub(r'(?<= -o )\S+', lambda _: f"'{out}'", link.replace(old, f"'{out}.o'")), shell=True, cwd=build, check=True)
os.remove(out + '.o')
