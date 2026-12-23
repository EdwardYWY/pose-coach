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

## Download size and start-up (2026-12-23, `load_speed.cjs`, CPU 4x slower)
The test now copies GitHub Pages more closely: models are sent with gzip too, and after every publish all files count as new
(Pages makes its etags from the publish time). Outside addresses are blocked by name lookup, because Playwright's `route()`
switches the browser cache off. So these numbers cannot be compared with the table above.

| | before | after |
|---|---|---|
| first visit, slow phone (tries both models) | 17.0 MB, 23.6 s (3 runs: 23.5 to 23.6) | 14.1 MB, 21.8 s (3 runs: 21.3 to 22.0) |
| the same at 5 Mbit/s (1 run) | 44.8 s | 38.7 s |
| first visit, faster phone (full model only) | 12.3 MB | 11.8 MB |
| first visit after the site was published again, slow phone | 9.0 MB, 5.0 s | 0.3 MB, 1.5 s |
| other return visits, slow phone | 0 MB, 1.4 s | 0 MB, 1.6 s (same within the noise in longer tests) |

- full and lite carry the same "find the person" network, so it is stored once. Bytes are regrouped so that gzip packs them better. Results are
  bit for bit the same as with Google's files (36 pictures of the 3D figure, both models).
- `wasm-opt -Oz` makes the engine only 0.6% smaller after gzip, so it stays exactly as Google published it. three.js cannot be cut further with esbuild.
- Tried and dropped: engine in Cache Storage (first 40 detections 6.6 s instead of 5.7 s, Chrome loses its optimized code);
  loading three.js earlier (demo 0.2 s sooner, but the exercise part 0.1 to 0.4 s later).
- About 16 of the 22 s on a slow phone's first visit are the one-time speed test, not the download.
