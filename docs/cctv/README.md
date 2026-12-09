# CCTV Dataset Documentation (ORION)

This directory contains the verified metadata and inventory for the CCTV playback dataset used in ORION development.

> [!IMPORTANT]
> **Demo Tower Assignment (`A1`)**: The source CCTV dataset does **not** contain physical tower identifiers. All 36 clips in [`A1_CCTV_Metadata.csv`](./A1_CCTV_Metadata.csv) are assigned to tower `A1` strictly as a **demo tower assignment** for development and testing—not a verified physical tower mapping.

## Dataset Overview

- **Total Clips**: 36 `.mp4` files (295.99 MiB total; 4.78 MiB min, 16.42 MiB max)
- **Format & Codec**: MP4 (`ftyp` + `avc1` H.264, `yuv420p`, `854x480`, `12.5 fps`, no audio)
- **Browser Compatibility**: All 36 clips are encoded with `faststart` (`moov` atom before `mdat`) and are **directly browser-playable** without transcoding. (Original Dahua `.dav` HEVC 1080p recordings were already converted to MP4 H.264 prior to packaging.)
- **Supabase Upload Limits**: Every clip is under 17 MiB, well within Supabase's 50 MB single-file upload limit.

### Recording Dates & Camera Coverage

| Recording Date | Time Window | Camera IDs | Clip Count | Notes |
|---|---|---|---|---|
| `2023-02-01` | `16:00:00` – `16:59:59` | `ch2`, `ch3` | 12 (6 per camera) | 10-minute segments |
| `2023-02-03` | `23:00:00` – `00:00:02` (+1d) | `ch4`, `ch5` | 12 (6 per camera) | `ch5_235004.mp4` crosses midnight into `2023-02-04T00:00:02` |
| `2023-02-10` | `08:00:00` – `08:59:59` | `ch1`, `ch3` | 12 (6 per camera) | 10-minute segments |

- **Camera IDs present**: `ch1`, `ch2`, `ch3`, `ch4`, `ch5` (5 cameras total; `ch6` was not included in the source dataset).
- **CH5 Midnight Rollover**: `ch5_235004.mp4` starts at `2023-02-03T23:50:04` and ends at `2023-02-04T00:00:02` (duration `598.0` seconds). Playback queries and date filters must account for clips whose `end_time` crosses into the next calendar date.

## Private Supabase Storage Upload Instructions

**Do not commit video files (`.mp4`, `.dav`) or dataset archives (`.zip`) to Git.**

The actual `.mp4` files must be uploaded separately to your **private Supabase Storage bucket** (e.g., `cctv-footage`) with RLS policies restricting access to authorized users.

### Expected Storage Folder Structure

Upload the clips preserving the `A1` demo tower prefix and the dataset's `day_YYYY-MM-DD/cam_chN/` hierarchy:

```text
<private-cctv-bucket>/
└── A1/
    ├── day_2023-02-01/
    │   ├── cam_ch2/
    │   │   ├── ch2_160000.mp4
    │   │   ├── ch2_161000.mp4
    │   │   ├── ch2_162000.mp4
    │   │   ├── ch2_163000.mp4
    │   │   ├── ch2_164000.mp4
    │   │   └── ch2_165000.mp4
    │   └── cam_ch3/
    │       ├── ch3_160000.mp4
    │       ├── ch3_161000.mp4
    │       ├── ch3_162000.mp4
    │       ├── ch3_163000.mp4
    │       ├── ch3_164000.mp4
    │       └── ch3_165000.mp4
    ├── day_2023-02-03/
    │   ├── cam_ch4/
    │   │   ├── ch4_230000.mp4
    │   │   ├── ch4_231000.mp4
    │   │   ├── ch4_232000.mp4
    │   │   ├── ch4_233000.mp4
    │   │   ├── ch4_234000.mp4
    │   │   └── ch4_235000.mp4
    │   └── cam_ch5/
    │       ├── ch5_230004.mp4
    │       ├── ch5_231004.mp4
    │       ├── ch5_232004.mp4
    │       ├── ch5_233004.mp4
    │       ├── ch5_234004.mp4
    │       └── ch5_235004.mp4
    └── day_2023-02-10/
        ├── cam_ch1/
        │   ├── ch1_080000.mp4
        │   ├── ch1_081000.mp4
        │   ├── ch1_082000.mp4
        │   ├── ch1_083000.mp4
        │   ├── ch1_084000.mp4
        │   └── ch1_085000.mp4
        └── cam_ch3/
            ├── ch3_080000.mp4
            ├── ch3_081000.mp4
            ├── ch3_082000.mp4
            ├── ch3_083000.mp4
            ├── ch3_084000.mp4
            └── ch3_085000.mp4
```

## Files in This Folder

- [`README.md`](./README.md) — Overview, demo tower notice, format details, and Supabase Storage upload structure.
- [`dataset_inventory.md`](./dataset_inventory.md) — Complete 36-clip verified inventory table and metadata notes.
- [`A1_CCTV_Metadata.csv`](./A1_CCTV_Metadata.csv) — Machine-readable CSV metadata for all 36 clips with `A1` demo tower assignment and expected storage paths.
