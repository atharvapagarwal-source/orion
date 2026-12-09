# CCTV Dataset Inventory

Verified inventory of all **36 video clips** inspected from `cctv_dataset.zip` (original archive not stored in Git).

> [!NOTE]
> **Demo Tower Assignment**: `tower_id = A1` is a **demo assignment** for development and UI integration testing. The source dataset did not include physical tower IDs.

## Verification Summary

| Metric | Value |
|---|---|
| Total Video Clips | 36 |
| Total Video Size | 295.99 MiB (310,367,183 bytes) |
| Min / Max Clip Size | 4.78 MiB / 16.42 MiB |
| Container & Codec | MP4 (`ftyp`), H.264 (`avc1`), `yuv420p`, no audio |
| Resolution & Frame Rate | `854x480` @ `12.5 fps` |
| Streaming Readiness | `faststart = true` (`moov` before `mdat`) — browser-playable |
| Recording Dates | `2023-02-01`, `2023-02-03`, `2023-02-10` |
| Camera IDs | `ch1`, `ch2`, `ch3`, `ch4`, `ch5` |

### Key Edge Cases & Notes

1. **Unverified Tower Mapping**: `A1` is assigned as a demo tower only.
2. **CH5 Midnight Rollover**: `ch5_235004.mp4` starts on `2023-02-03T23:50:04` and ends on `2023-02-04T00:00:02` (duration `598.0` s).
3. **Timestamp Provenance**: Time-of-day values were derived from the original Dahua `.dav` filenames during pre-conversion to MP4 H.264.

---

## Complete Clip Inventory (36 Clips)

| # | Original Filename | Format | Size (Bytes / MiB) | Tower ID (Demo) | Camera ID | Recording Start | Recording End | Duration (s) | Browser Playable |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `ch2_160000.mp4` | MP4 (H.264) | 7,783,936 (7.42 MiB) | `A1` *(demo)* | `ch2` | `2023-02-01T16:00:00` | `2023-02-01T16:10:00` | 600.0 | Yes (faststart) |
| 2 | `ch2_161000.mp4` | MP4 (H.264) | 7,184,169 (6.85 MiB) | `A1` *(demo)* | `ch2` | `2023-02-01T16:10:00` | `2023-02-01T16:20:00` | 600.0 | Yes (faststart) |
| 3 | `ch2_162000.mp4` | MP4 (H.264) | 7,327,891 (6.99 MiB) | `A1` *(demo)* | `ch2` | `2023-02-01T16:20:00` | `2023-02-01T16:30:00` | 600.0 | Yes (faststart) |
| 4 | `ch2_163000.mp4` | MP4 (H.264) | 11,343,482 (10.82 MiB) | `A1` *(demo)* | `ch2` | `2023-02-01T16:30:00` | `2023-02-01T16:40:00` | 600.0 | Yes (faststart) |
| 5 | `ch2_164000.mp4` | MP4 (H.264) | 8,182,083 (7.80 MiB) | `A1` *(demo)* | `ch2` | `2023-02-01T16:40:00` | `2023-02-01T16:50:00` | 600.0 | Yes (faststart) |
| 6 | `ch2_165000.mp4` | MP4 (H.264) | 10,921,800 (10.42 MiB) | `A1` *(demo)* | `ch2` | `2023-02-01T16:50:00` | `2023-02-01T16:59:59` | 599.0 | Yes (faststart) |
| 7 | `ch3_160000.mp4` | MP4 (H.264) | 7,955,809 (7.59 MiB) | `A1` *(demo)* | `ch3` | `2023-02-01T16:00:00` | `2023-02-01T16:10:00` | 600.0 | Yes (faststart) |
| 8 | `ch3_161000.mp4` | MP4 (H.264) | 7,746,117 (7.39 MiB) | `A1` *(demo)* | `ch3` | `2023-02-01T16:10:00` | `2023-02-01T16:20:00` | 600.0 | Yes (faststart) |
| 9 | `ch3_162000.mp4` | MP4 (H.264) | 7,903,534 (7.54 MiB) | `A1` *(demo)* | `ch3` | `2023-02-01T16:20:00` | `2023-02-01T16:30:00` | 600.0 | Yes (faststart) |
| 10 | `ch3_163000.mp4` | MP4 (H.264) | 9,080,314 (8.66 MiB) | `A1` *(demo)* | `ch3` | `2023-02-01T16:30:00` | `2023-02-01T16:40:00` | 600.0 | Yes (faststart) |
| 11 | `ch3_164000.mp4` | MP4 (H.264) | 5,336,546 (5.09 MiB) | `A1` *(demo)* | `ch3` | `2023-02-01T16:40:00` | `2023-02-01T16:50:00` | 600.0 | Yes (faststart) |
| 12 | `ch3_165000.mp4` | MP4 (H.264) | 8,467,861 (8.08 MiB) | `A1` *(demo)* | `ch3` | `2023-02-01T16:50:00` | `2023-02-01T16:59:59` | 599.0 | Yes (faststart) |
| 13 | `ch4_230000.mp4` | MP4 (H.264) | 9,048,922 (8.63 MiB) | `A1` *(demo)* | `ch4` | `2023-02-03T23:00:00` | `2023-02-03T23:10:00` | 600.0 | Yes (faststart) |
| 14 | `ch4_231000.mp4` | MP4 (H.264) | 9,197,884 (8.77 MiB) | `A1` *(demo)* | `ch4` | `2023-02-03T23:10:00` | `2023-02-03T23:20:00` | 600.0 | Yes (faststart) |
| 15 | `ch4_232000.mp4` | MP4 (H.264) | 8,705,443 (8.30 MiB) | `A1` *(demo)* | `ch4` | `2023-02-03T23:20:00` | `2023-02-03T23:30:00` | 600.0 | Yes (faststart) |
| 16 | `ch4_233000.mp4` | MP4 (H.264) | 9,520,585 (9.08 MiB) | `A1` *(demo)* | `ch4` | `2023-02-03T23:30:00` | `2023-02-03T23:40:00` | 600.0 | Yes (faststart) |
| 17 | `ch4_234000.mp4` | MP4 (H.264) | 8,828,707 (8.42 MiB) | `A1` *(demo)* | `ch4` | `2023-02-03T23:40:00` | `2023-02-03T23:50:00` | 600.0 | Yes (faststart) |
| 18 | `ch4_235000.mp4` | MP4 (H.264) | 8,581,050 (8.18 MiB) | `A1` *(demo)* | `ch4` | `2023-02-03T23:50:00` | `2023-02-03T23:59:59` | 599.0 | Yes (faststart) |
| 19 | `ch5_230004.mp4` | MP4 (H.264) | 5,300,928 (5.06 MiB) | `A1` *(demo)* | `ch5` | `2023-02-03T23:00:04` | `2023-02-03T23:10:04` | 600.0 | Yes (faststart) |
| 20 | `ch5_231004.mp4` | MP4 (H.264) | 5,286,015 (5.04 MiB) | `A1` *(demo)* | `ch5` | `2023-02-03T23:10:04` | `2023-02-03T23:20:04` | 600.0 | Yes (faststart) |
| 21 | `ch5_232004.mp4` | MP4 (H.264) | 5,214,921 (4.97 MiB) | `A1` *(demo)* | `ch5` | `2023-02-03T23:20:04` | `2023-02-03T23:30:04` | 600.0 | Yes (faststart) |
| 22 | `ch5_233004.mp4` | MP4 (H.264) | 5,274,850 (5.03 MiB) | `A1` *(demo)* | `ch5` | `2023-02-03T23:30:04` | `2023-02-03T23:40:04` | 600.0 | Yes (faststart) |
| 23 | `ch5_234004.mp4` | MP4 (H.264) | 5,085,437 (4.85 MiB) | `A1` *(demo)* | `ch5` | `2023-02-03T23:40:04` | `2023-02-03T23:50:04` | 600.0 | Yes (faststart) |
| 24 | `ch5_235004.mp4` | MP4 (H.264) | 5,329,177 (5.08 MiB) | `A1` *(demo)* | `ch5` | `2023-02-03T23:50:04` | `2023-02-04T00:00:02` | 598.0 | Yes (faststart) |
| 25 | `ch1_080000.mp4` | MP4 (H.264) | 12,997,813 (12.40 MiB) | `A1` *(demo)* | `ch1` | `2023-02-10T08:00:00` | `2023-02-10T08:10:00` | 600.0 | Yes (faststart) |
| 26 | `ch1_081000.mp4` | MP4 (H.264) | 13,426,743 (12.80 MiB) | `A1` *(demo)* | `ch1` | `2023-02-10T08:10:00` | `2023-02-10T08:20:00` | 600.0 | Yes (faststart) |
| 27 | `ch1_082000.mp4` | MP4 (H.264) | 13,137,433 (12.53 MiB) | `A1` *(demo)* | `ch1` | `2023-02-10T08:20:00` | `2023-02-10T08:30:00` | 600.0 | Yes (faststart) |
| 28 | `ch1_083000.mp4` | MP4 (H.264) | 12,519,144 (11.94 MiB) | `A1` *(demo)* | `ch1` | `2023-02-10T08:30:00` | `2023-02-10T08:40:00` | 600.0 | Yes (faststart) |
| 29 | `ch1_084000.mp4` | MP4 (H.264) | 17,212,431 (16.42 MiB) | `A1` *(demo)* | `ch1` | `2023-02-10T08:40:00` | `2023-02-10T08:50:00` | 600.0 | Yes (faststart) |
| 30 | `ch1_085000.mp4` | MP4 (H.264) | 10,449,840 (9.97 MiB) | `A1` *(demo)* | `ch1` | `2023-02-10T08:50:00` | `2023-02-10T08:59:59` | 599.0 | Yes (faststart) |
| 31 | `ch3_080000.mp4` | MP4 (H.264) | 9,383,172 (8.95 MiB) | `A1` *(demo)* | `ch3` | `2023-02-10T08:00:00` | `2023-02-10T08:10:00` | 600.0 | Yes (faststart) |
| 32 | `ch3_081000.mp4` | MP4 (H.264) | 5,409,893 (5.16 MiB) | `A1` *(demo)* | `ch3` | `2023-02-10T08:10:00` | `2023-02-10T08:20:00` | 600.0 | Yes (faststart) |
| 33 | `ch3_082000.mp4` | MP4 (H.264) | 5,015,637 (4.78 MiB) | `A1` *(demo)* | `ch3` | `2023-02-10T08:20:00` | `2023-02-10T08:30:00` | 600.0 | Yes (faststart) |
| 34 | `ch3_083000.mp4` | MP4 (H.264) | 5,370,082 (5.12 MiB) | `A1` *(demo)* | `ch3` | `2023-02-10T08:30:00` | `2023-02-10T08:40:00` | 600.0 | Yes (faststart) |
| 35 | `ch3_084000.mp4` | MP4 (H.264) | 12,358,283 (11.79 MiB) | `A1` *(demo)* | `ch3` | `2023-02-10T08:40:00` | `2023-02-10T08:50:00` | 600.0 | Yes (faststart) |
| 36 | `ch3_085000.mp4` | MP4 (H.264) | 8,480,543 (8.09 MiB) | `A1` *(demo)* | `ch3` | `2023-02-10T08:50:00` | `2023-02-10T08:59:59` | 599.0 | Yes (faststart) |
