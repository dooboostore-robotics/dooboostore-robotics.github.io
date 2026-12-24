import json, sys, torch
from pathlib import Path
from srf_gym.registry import Task
from srf_gym.train import load_policy
torch.set_num_threads(4)
run = Path(sys.argv[1]); out = Path(sys.argv[2])
data = {}
for n in sys.argv[3:]:
    ck = str(run / 'checkpoints' / f'model_{n}.pt')
    task = Task('rl_nav')
    cfg, agent = task.cfgs(['env.command.scenes=scenes_test.txt'], ck, play=True)
    env = task.env(cfg); ev = task.evaluation(env)
    with torch.inference_mode():
        pol = load_policy(env, agent, ck); yaws = []
        def act(obs):
            yaws.append(env.yaw.clone()); return pol(obs)
        res = ev.rollout(act); yaws.append(env.yaw.clone())
    c = env.command; N = env.num_envs
    tr = torch.stack(ev.track, 1).cpu(); yw = torch.stack(yaws[:tr.shape[1]], 1).cpu(); tr = torch.cat([tr, yw[..., None]], 2)
    end = [('arrive' if res['arrive'][i] else 'contact' if res['contact'][i] else 'time_out') for i in range(N)]
    print(n, N, tr.shape, {k: round(float(res[k].mean()), 4) for k in ('arrive', 'contact', 'time_out', 'seconds')}, flush=True)
    data[n] = dict(track=[[[round(float(v), 3) for v in p] for p in t] for t in tr.tolist()], end=end, seconds=[round(float(s), 1) for s in res['seconds']])
    if 'walls' not in data:
        data['walls'] = [[[round(v, 3) for v in p] for p in w] for w in env.walls.cpu().tolist()]
        data['boxes'] = c.boxes[:N].cpu().tolist(); data['goal'] = c.goal[:N].cpu().tolist(); data['start'] = c.start[:N].cpu().tolist(); data['blocked'] = c.blocked[:N].cpu().tolist(); data['box'] = env.box.cpu().tolist()
    del env, ev; torch.cuda.empty_cache()
json.dump(data, open(out, 'w'))
