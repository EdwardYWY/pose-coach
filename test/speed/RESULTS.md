# Speed on slow phones (2026-12-18)

Pose detection is the only slow part: the exercise logic in `coach.js` runs about 11,000x faster than real time.
"Slow phone" is imitated with Chrome CPU throttling on a cloud machine without a graphics chip, so GPU numbers
here come from software emulation. Real phones will differ; the page measures its own phone instead of trusting these.

## Detection time per frame (squat video, 373 frames)
| model | this machine | CPU 4x slower | CPU 6x slower |
|---|---|---|---|
| full (CPU) | 49 ms | 213 ms | 325 ms |
| lite (CPU) | 33 ms | 143 ms | 213 ms |
| heavy (CPU) | 178 ms | - | - |
Smaller input images barely help (lite 143 -> 135 ms at half width): the model resizes to 256x256 itself.
Lite vs heavy knee angle: median 2.6°, p90 6.1° (full: 1.8°, 3.7°), with occasional bad frames that the median filter removes.
CPU and GPU paths give the same landmarks (knee angle diff median 0.7°).

## Counting at low frame rates (EC3D held-out subjects, simulated by skipping frames)
Before: filters counted frames, so at 5 fps side-view squats counted 60/69, lunges 56/63, front-view false alarms 23%.
After (filters use time windows): 5 fps squats 69/69, lunges 63/63, 0% false alarms; 3 fps squats 68/69.
Plank at 5 fps detected nothing before (steadiness check edge case); now sag 75%, pike 53%, false alarms 6%.
At 30 fps results are unchanged except small shifts on one angled lunge camera (dev) and one summary line.

## Whole page, analysing the 15 s squat video
| machine | before: detections/s, reps | after: detections/s, reps, setting chosen |
|---|---|---|
| normal | 4.7/s, 3/3 | 17.7/s, 3/3, full/CPU |
| CPU 4x slower | 3.3/s, 2/3 | 6.0/s, 3/3, lite/GPU |
| CPU 6x slower | 2.5/s, 2/3 | 5.6/s, 3/3, lite/GPU |
Before, the page always used the "GPU" path, which on this machine is a slow software emulation (162 ms vs 48 ms on CPU).
Now the first visit times the options on a picture of the 3D figure and remembers the fastest (first visit 6-18 s, later 1-3 s).

## Start-up (2026-12-22, `load_speed.cjs`, CPU 4x slower, 20 Mbit/s, web font not counted)
| | before (3 runs) | after (2 runs) |
|---|---|---|
| first visit, until ready | 35.1 to 36.1 s | 23.8 to 24.3 s |
| later visits, until ready | 6.8 to 7.5 s | 5.4 to 5.8 s |
| downloaded on first visit | 30.7 MB | 18.8 MB |
| exercise icons shown | 1.7 to 1.9 s | 0.5 to 0.9 s |
| 3D demo, draw calls in 5 s | about 16,600 | about 5,900 |
| 3D demo, graphics buffers never freed in 5 s | about 600 | 0 |

The engine (.wasm) used to be downloaded and compiled again for every option in the speed test. Now it is compiled once and shared.
Detection time per frame is unchanged.
