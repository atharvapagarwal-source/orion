import React, { useEffect, useMemo, useState } from 'react';
import {
  Video,
  Calendar,
  Camera,
  Clock,
  AlertCircle,
  Play,
  Lock,
  Film,
  Info,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { isMissingSchemaError } from '../lib/auth';
import type { CCTVRecordingRecord, UserSession } from '../types';
import { Badge } from '../components/common/Badge';

interface CCTVViewProps {
  session?: UserSession;
}

export const CCTVView: React.FC<CCTVViewProps> = ({ session }) => {
  const activeTower =
    session?.towers.find((t) => t.code === session.selectedTower) || session?.towers[0];
  const noTowerAssigned = !!session && session.towers.length === 0;

  const [recordings, setRecordings] = useState<CCTVRecordingRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(!!session && !session.isLocalDemo);
  const [error, setError] = useState<string | null>(null);

  const [selectedDate, setSelectedDate] = useState<string>('All');
  const [selectedCameraId, setSelectedCameraId] = useState<string>('All');
  const [activeRecording, setActiveRecording] = useState<CCTVRecordingRecord | null>(null);
  const [signedVideoUrl, setSignedVideoUrl] = useState<string | null>(null);
  const [videoLoading, setVideoLoading] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const loadRecordings = async () => {
      if (!session || session.isLocalDemo) {
        setRecordings([]);
        setActiveRecording(null);
        setLoading(false);
        return;
      }

      if (!activeTower) {
        setRecordings([]);
        setActiveRecording(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      const { data, error: queryErr } = await supabase
        .from('cctv_recordings')
        .select('*')
        .eq('tower_id', activeTower.id)
        .order('recording_date', { ascending: false })
        .order('recorded_at', { ascending: false });

      if (cancelled) return;

      if (queryErr) {
        if (isMissingSchemaError(queryErr)) {
          setError(
            'Table "cctv_recordings" is not configured yet. Run supabase/migrations/006_cctv_recordings.sql in your Supabase SQL Editor.'
          );
        } else {
          setError(queryErr.message);
        }
        setRecordings([]);
        setActiveRecording(null);
        setLoading(false);
        return;
      }

      const rows = (data || []) as CCTVRecordingRecord[];
      setRecordings(rows);

      // Default date selector to newest available recording_date
      const dates = Array.from(new Set(rows.map((r) => r.recording_date))).sort((a, b) =>
        b.localeCompare(a)
      );
      setSelectedDate(dates[0] || 'All');
      setSelectedCameraId('All');
      setActiveRecording(rows[0] || null);
      setLoading(false);
    };

    loadRecordings();
    return () => {
      cancelled = true;
    };
  }, [activeTower?.id, session?.isLocalDemo]);

  const availableDates = useMemo(
    () =>
      Array.from(new Set(recordings.map((r) => r.recording_date))).sort((a, b) =>
        b.localeCompare(a)
      ),
    [recordings]
  );

  const availableCameras = useMemo(() => {
    const map = new Map<string, string>();
    recordings.forEach((r) => {
      if (!map.has(r.camera_id)) {
        map.set(r.camera_id, r.camera_name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [recordings]);

  const filteredRecordings = useMemo(
    () =>
      recordings.filter((r) => {
        const dateOk = selectedDate === 'All' || r.recording_date === selectedDate;
        const camOk = selectedCameraId === 'All' || r.camera_id === selectedCameraId;
        return dateOk && camOk;
      }),
    [recordings, selectedDate, selectedCameraId]
  );

  // Keep activeRecording in sync with current filters
  useEffect(() => {
    if (filteredRecordings.length === 0) {
      setActiveRecording(null);
      return;
    }
    if (!activeRecording || !filteredRecordings.some((r) => r.id === activeRecording.id)) {
      setActiveRecording(filteredRecordings[0]);
    }
  }, [filteredRecordings]);

  // Request a short-lived signed URL from private Supabase Storage bucket 'cctv-recordings'
  useEffect(() => {
    let cancelled = false;

    const loadSignedUrl = async () => {
      if (!activeRecording || session?.isLocalDemo) {
        setSignedVideoUrl(null);
        setVideoError(null);
        return;
      }

      setVideoLoading(true);
      setVideoError(null);
      setSignedVideoUrl(null);

      const cleanStoragePath = activeRecording.storage_path
        .trim()
        .replace(/^\/+/, '')
        .replace(/^cctv-recordings\//, '');

      const { data, error: signErr } = await supabase.storage
        .from('cctv-recordings')
        .createSignedUrl(cleanStoragePath, 3600);

      if (cancelled) return;

      if (signErr || !data?.signedUrl) {
        const rawMsg = signErr?.message || '';
        const isNotFound = rawMsg.toLowerCase().includes('object not found');
        setVideoError(
          isNotFound
            ? `Storage returned "Object not found" for "${cleanStoragePath}". Verify the file exists in private bucket "cctv-recordings" and that migration 007_cctv_storage_rls_fix.sql has been applied so your role has SELECT access on storage.objects for Tower ${activeTower?.code || ''}.`
            : rawMsg || `Could not create signed URL for "${cleanStoragePath}".`
        );
        setSignedVideoUrl(null);
      } else {
        setSignedVideoUrl(data.signedUrl);
      }
      setVideoLoading(false);
    };

    loadSignedUrl();
    return () => {
      cancelled = true;
    };
  }, [activeRecording?.id, activeRecording?.storage_path, session?.isLocalDemo]);

  if (noTowerAssigned) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-slate-200 text-center space-y-3">
        <Lock className="w-10 h-10 text-slate-400 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">No Tower Assigned</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          CCTV recordings are scoped strictly to your assigned tower(s).
        </p>
      </div>
    );
  }

  if (session?.isLocalDemo) {
    return (
      <div className="glass-panel rounded-2xl p-10 border border-amber-200 bg-amber-50/50 text-center space-y-3">
        <Lock className="w-10 h-10 text-amber-600 mx-auto" />
        <h2 className="text-lg font-bold font-display text-slate-900">
          CCTV Video Archive Requires Authenticated Access
        </h2>
        <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
          DEMO (Read-Only) mode cannot access private Supabase Storage CCTV recordings. Sign in with an authorized Admin, Manager, or Security account assigned to a tower to play its recordings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Honest Archive & Demo/Unverified Label Banner */}
      <div className="glass-panel rounded-2xl p-4 border border-slate-200 bg-gradient-to-r from-white via-white to-teal-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-teal-50 text-teal-600 border border-teal-200">
            <Film className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 flex flex-wrap items-center gap-2">
              Recorded CCTV Video Archive {activeTower ? `· ${activeTower.code}` : ''}
              <Badge variant="warning">Demo / Unverified Recordings</Badge>
            </h2>
            <p className="text-xs text-slate-500">
              Playback of archived video files from Supabase Storage (<code>cctv-recordings</code>). Live streaming and automated AI object detection are not active.
            </p>
          </div>
        </div>

        {/* Date Selector & Camera Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-teal-600" />
            <select
              aria-label="Recording Date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent font-mono text-slate-900 outline-none cursor-pointer"
            >
              <option value="All">All Dates</option>
              {availableDates.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs">
            <Camera className="w-3.5 h-3.5 text-teal-600" />
            <select
              aria-label="Camera Filter"
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              className="bg-transparent text-slate-900 font-medium outline-none cursor-pointer"
            >
              <option value="All">All Cameras</option>
              {availableCameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} · {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-xs text-rose-800 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>CCTV metadata error:</strong> {error}
          </div>
        </div>
      )}

      {/* Video Player */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-200">
        <div className="bg-slate-950 aspect-video max-h-[440px] w-full flex items-center justify-center relative">
          {loading ? (
            <div className="text-xs text-slate-300 font-mono">Loading CCTV recordings...</div>
          ) : !activeRecording ? (
            <div className="text-center space-y-2 p-6">
              <Video className="w-10 h-10 text-slate-500 mx-auto" />
              <p className="text-xs text-slate-300">
                No recordings match the selected tower, date, and camera filter.
              </p>
            </div>
          ) : videoLoading ? (
            <div className="text-xs text-slate-300 font-mono">
              Generating signed playback URL...
            </div>
          ) : videoError ? (
            <div className="text-center space-y-2 p-6 max-w-md">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto" />
              <p className="text-xs text-amber-200 leading-relaxed">{videoError}</p>
            </div>
          ) : signedVideoUrl ? (
            <video
              key={signedVideoUrl}
              src={signedVideoUrl}
              controls
              playsInline
              preload="metadata"
              onError={() =>
                setVideoError(
                  `Signed URL was generated, but the browser failed to play "${activeRecording.storage_path}". Check MP4 codec (H.264/AAC) or signed URL expiration.`
                )
              }
              className="w-full h-full object-contain bg-black"
            />
          ) : null}
        </div>

        {activeRecording && (
          <div className="p-4 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-sm text-slate-900">{activeRecording.camera_name}</h3>
                <Badge variant={activeRecording.is_demo ? 'warning' : 'success'}>
                  {activeRecording.is_demo ? 'Demo / Unverified' : activeRecording.verification_status}
                </Badge>
              </div>
              <p className="text-slate-500 mt-0.5">
                {activeRecording.location} · {activeRecording.recording_date} ·{' '}
                <span className="font-mono">{activeRecording.storage_path}</span>
              </p>
            </div>

            {activeRecording.notes && (
              <div className="flex items-center gap-1.5 text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                <Info className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                <span>{activeRecording.notes}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Recordings Metadata Table */}
      <div className="glass-panel rounded-2xl p-6 border border-slate-200 space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">
              CCTV Recordings ({filteredRecordings.length})
            </h3>
            <p className="text-xs text-slate-500">
              Select any recording row below to load its video file from Supabase Storage.
            </p>
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-slate-500 py-4 text-center">Loading metadata...</p>
        ) : filteredRecordings.length === 0 ? (
          <div className="p-6 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
            No CCTV metadata records found for {activeTower?.name || 'this tower'}.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-mono text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="p-3 rounded-l-lg">Camera ID</th>
                  <th className="p-3">Camera Name</th>
                  <th className="p-3">Location</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Recorded At</th>
                  <th className="p-3 rounded-r-lg">Playback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredRecordings.map((rec) => {
                  const isCurrent = activeRecording?.id === rec.id;
                  return (
                    <tr
                      key={rec.id}
                      onClick={() => setActiveRecording(rec)}
                      className={`cursor-pointer transition-colors ${
                        isCurrent ? 'bg-teal-50/70' : 'hover:bg-slate-100'
                      }`}
                    >
                      <td className="p-3 font-mono font-bold text-teal-700">{rec.camera_id}</td>
                      <td className="p-3 font-medium text-slate-900">{rec.camera_name}</td>
                      <td className="p-3 text-slate-600">{rec.location}</td>
                      <td className="p-3 font-mono text-slate-600">{rec.recording_date}</td>
                      <td className="p-3">
                        <Badge variant={rec.is_demo ? 'warning' : 'success'}>
                          {rec.is_demo ? 'Demo / Unverified' : rec.verification_status}
                        </Badge>
                      </td>
                      <td className="p-3 text-slate-500 font-mono">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>{new Date(rec.recorded_at).toLocaleString()}</span>
                        </span>
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveRecording(rec);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 ${
                            isCurrent
                              ? 'bg-teal-600 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          <Play className="w-3 h-3" />
                          <span>{isCurrent ? 'Selected' : 'Play'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
