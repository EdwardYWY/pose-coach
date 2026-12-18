"""Convert EC3D raw OpenPose 2D detections into MediaPipe-style landmark sequences (JSON) for the JS test harness.
Usage: python3 -I convert_ec3d.py data.pickle data_3D.pickle out.json"""
import pickle, json, sys, collections
raw = pickle.load(open(sys.argv[1], 'rb'))
d3 = pickle.load(open(sys.argv[2], 'rb'))
# BODY_25 -> MediaPipe index
MAP = {0: 0, 5: 11, 2: 12, 6: 13, 3: 14, 7: 15, 4: 16, 12: 23, 9: 24, 13: 25, 10: 26, 14: 27, 11: 28, 21: 29, 24: 30, 19: 31, 22: 32}
# ground-truth rep segmentation: (act, sub, label) -> {frame: rep}
reps = collections.defaultdict(dict)
for act, sub, lab, rep, fr in d3['labels']:
    reps[(str(act), str(sub), int(lab))][int(fr)] = int(rep)
out = []
for act in ['SQUAT', 'Lunges', 'Plank']:
    for sub, labs in raw['frames'][act].items():
        for lab, frames in labs.items():
            names = sorted(frames)
            nums = [int(n.split('_')[1]) for n in names]
            gt = reps.get((act, sub, int(lab)), {})
            for cam in raw['params']:
                H, W = raw['params'][cam]['intrinsics']['image_shape']
                seq = []
                for n in names:
                    det = frames[n]['2D_op'].get(cam, {})
                    lm = [[0, 0, 0] for _ in range(33)]
                    for j, m in MAP.items():
                        if j in det:
                            x, y, c = (list(det[j]) + [1])[:3]
                            lm[m] = [round(float(x) / W, 5), round(float(y) / H, 5), round(float(c), 3)]
                    seq.append(lm)
                out.append({'act': act, 'sub': sub, 'label': int(lab), 'cam': cam, 'W': W, 'H': H, 'frames': nums,
                            'gtReps': len(set(gt.values())), 'repOf': [gt.get(f, 0) for f in nums], 'lm': seq})
json.dump(out, open(sys.argv[3], 'w'))
print(len(out), 'sequences')
