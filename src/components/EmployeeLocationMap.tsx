import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import MapLibreGL from "@maplibre/maplibre-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { MapPin, RefreshCw, Navigation, Clock, X } from "lucide-react-native";

MapLibreGL.setAccessToken(null);

const API_BASE_URL = "https://employ-trac.onrender.com";
const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  green: "#15803D",
  orange: "#EA8A25",
  red: "#DC2626",
  gray: "#94A3B8",
};

interface LocationPoint {
  latitude?: number | string;
  longitude?: number | string;
  address?: string;
  accuracy?: number | null;
  capturedAt?: string;
  receivedAt?: string;
}

interface AttendanceMapRecord {
  _id: string;
  employee?: {
    _id: string;
    name?: string;
    email?: string;
    profilePicture?: string;
  } | null;
  date: string;
  checkInTime?: string;
  checkOutTime?: string;
  status?: string;
  trackingActive?: boolean;
  lastLocationUpdate?: string | null;
  location?: LocationPoint | null;
  checkInLocation?: LocationPoint | null;
  checkOutLocation?: LocationPoint | null;
  locationHistory?: LocationPoint[];
}

interface EmployeeLocationMapProps {
  selectedDate?: string; // "YYYY-MM-DD"
}

const toLocalISO = (dateInput: string | Date) => {
  if (typeof dateInput === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateInput)) {
    return dateInput;
  }
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const toCoord = (value: any): number | null => {
  const n = Number(value);
  return Number.isFinite(n) && n !== 0 ? n : null;
};

const parsePoint = (loc?: LocationPoint | null) => {
  if (!loc) return null;
  const latitude = toCoord(loc.latitude);
  const longitude = toCoord(loc.longitude);
  if (latitude === null || longitude === null) return null;
  return {
    latitude,
    longitude,
    address: loc.address || "",
    capturedAt: loc.capturedAt || loc.receivedAt || "",
  };
};

const getPrimaryLocation = (r: AttendanceMapRecord) => {
  return (
    parsePoint(r.location) ||
    parsePoint(r.checkOutLocation) ||
    parsePoint(r.checkInLocation) ||
    (r.locationHistory?.length
      ? parsePoint(r.locationHistory[r.locationHistory.length - 1])
      : null)
  );
};

const getInitials = (name?: string) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts.length === 1
    ? parts[0].slice(0, 2).toUpperCase()
    : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const formatTime = (iso?: string | null) => {
  if (!iso) return "N/A";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "N/A";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const formatDateLabel = (targetISO: string) => {
  const todayISO = toLocalISO(new Date());
  if (targetISO === todayISO) return "Today";
  const d = new Date(`${targetISO}T00:00:00`);
  if (Number.isNaN(d.getTime())) return targetISO;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const MarkerAvatar = ({
  name,
  profilePicture,
  borderColor,
}: {
  name?: string;
  profilePicture?: string;
  borderColor: string;
}) => {
  const [imgError, setImgError] = useState(false);

  return (
    <View
      className="w-10 h-10 rounded-full items-center justify-center overflow-hidden bg-white"
      style={{ borderWidth: 2.5, borderColor }}
    >
      {profilePicture && !imgError ? (
        <Image
          source={{ uri: `${API_BASE_URL}/${profilePicture}` }}
          onError={() => setImgError(true)}
          className="w-full h-full"
        />
      ) : (
        <View
          className="w-full h-full items-center justify-center"
          style={{ backgroundColor: COLORS.purple }}
        >
          <Text className="text-white text-xs font-bold">
            {getInitials(name)}
          </Text>
        </View>
      )}
    </View>
  );
};

export default function EmployeeLocationMap({
  selectedDate,
}: EmployeeLocationMapProps) {
  const cameraRef = useRef<MapLibreGL.Camera | null>(null);
  const [records, setRecords] = useState<AttendanceMapRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "active" | "late" | "done">(
    "all"
  );
  const [selected, setSelected] = useState<AttendanceMapRecord | null>(null);

  const targetDateISO = useMemo(
    () => (selectedDate ? toLocalISO(selectedDate) : toLocalISO(new Date())),
    [selectedDate]
  );

  const fetchLocations = async (dateISO: string) => {
    try {
      setLoading(true);
      setErrorMsg(null);

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        setErrorMsg("Login token missing. Please login again.");
        setRecords([]);
        return;
      }

      const res = await fetch(`${API_BASE_URL}/attendance`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      if (!res.ok) {
        let msg = `Server error (${res.status})`;
        try {
          const errBody = await res.json();
          if (errBody?.message) msg = errBody.message;
        } catch {}
        setErrorMsg(msg);
        setRecords([]);
        return;
      }

      const body = await res.json();
      const list: AttendanceMapRecord[] = Array.isArray(body?.data)
        ? body.data
        : [];

      const matchingWithCoords = list.filter((r) => {
        if (!r?.date) return false;
        const matchesDate = toLocalISO(r.date) === dateISO;
        return matchesDate && Boolean(getPrimaryLocation(r));
      });

      setRecords(matchingWithCoords);
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to load employee locations.");
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSelected(null);
    fetchLocations(targetDateISO);
  }, [targetDateISO]);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filter === "active") return Boolean(r.trackingActive);
      if (filter === "late") return r.status === "late";
      if (filter === "done") return Boolean(r.checkOutTime);
      return true;
    });
  }, [records, filter]);

  const fitCoords = (coords: Array<{ latitude: number; longitude: number }>) => {
    if (!cameraRef.current || coords.length === 0) return;
    if (coords.length === 1) {
      cameraRef.current.setCamera({
        centerCoordinate: [coords[0].longitude, coords[0].latitude],
        zoomLevel: 14,
        animationDuration: 400,
      });
      return;
    }

    const lats = coords.map((c) => c.latitude);
    const lngs = coords.map((c) => c.longitude);
    const ne: [number, number] = [Math.max(...lngs), Math.max(...lats)];
    const sw: [number, number] = [Math.min(...lngs), Math.min(...lats)];

    cameraRef.current.fitBounds(ne, sw, [60, 60, 60, 60], 400);
  };

  const fitAllMarkers = () => {
    const coords: Array<{ latitude: number; longitude: number }> = [];
    filteredRecords.forEach((r) => {
      const primary = getPrimaryLocation(r);
      if (primary) {
        coords.push({
          latitude: primary.latitude,
          longitude: primary.longitude,
        });
      }
    });
    fitCoords(coords);
  };

  useEffect(() => {
    if (filteredRecords.length > 0 && !selected) {
      const t = setTimeout(fitAllMarkers, 400);
      return () => clearTimeout(t);
    }
  }, [filteredRecords, selected]);

  useEffect(() => {
    if (!selected) return;
    const coords: Array<{ latitude: number; longitude: number }> = [];

    const checkIn = parsePoint(selected.checkInLocation);
    const checkOut = parsePoint(selected.checkOutLocation);

    if (checkIn)
      coords.push({ latitude: checkIn.latitude, longitude: checkIn.longitude });
    if (checkOut)
      coords.push({
        latitude: checkOut.latitude,
        longitude: checkOut.longitude,
      });

    if (selected.locationHistory?.length) {
      selected.locationHistory.forEach((p) => {
        const parsed = parsePoint(p);
        if (parsed)
          coords.push({ latitude: parsed.latitude, longitude: parsed.longitude });
      });
    }

    fitCoords(coords);
  }, [selected]);

  const getMarkerColor = (r: AttendanceMapRecord) => {
    if (r.status === "late") return COLORS.orange;
    if (r.trackingActive) return COLORS.green;
    return COLORS.gray;
  };

  const selectedCheckIn = selected ? parsePoint(selected.checkInLocation) : null;
  const selectedCheckOut = selected
    ? parsePoint(selected.checkOutLocation)
    : null;

  const selectedRoute = useMemo(() => {
    if (!selected) return [];
    if (selected.locationHistory?.length) {
      const pts = selected.locationHistory
        .map((p) => parsePoint(p))
        .filter(Boolean)
        .map((p) => [p!.longitude, p!.latitude] as [number, number]);
      if (pts.length > 1) return pts;
    }

    const fallback: [number, number][] = [];
    if (selectedCheckIn) {
      fallback.push([selectedCheckIn.longitude, selectedCheckIn.latitude]);
    }
    if (selectedCheckOut) {
      fallback.push([selectedCheckOut.longitude, selectedCheckOut.latitude]);
    }
    return fallback;
  }, [selected, selectedCheckIn, selectedCheckOut]);

  const routeGeoJson = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features:
        selectedRoute.length > 1
          ? [
              {
                type: "Feature" as const,
                properties: {},
                geometry: {
                  type: "LineString" as const,
                  coordinates: selectedRoute,
                },
              },
            ]
          : [],
    }),
    [selectedRoute]
  );

  const initialCoords = filteredRecords.length
    ? getPrimaryLocation(filteredRecords[0])
    : null;

  return (
    <View className="bg-white rounded-2xl p-4">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-3">
        <View>
          <Text className="text-base font-bold" style={{ color: COLORS.text }}>
            Live Employee Locations
          </Text>
          <Text className="text-xs mt-0.5" style={{ color: COLORS.muted }}>
            {formatDateLabel(targetDateISO)} • {filteredRecords.length} shown
          </Text>
        </View>

        <View className="flex-row">
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setSelected(null);
              fitAllMarkers();
            }}
            className="p-2 rounded-xl mr-2"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Navigation size={16} color={COLORS.navy} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setSelected(null);
              fetchLocations(targetDateISO);
            }}
            className="p-2 rounded-xl"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <RefreshCw size={16} color={COLORS.purple} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Filter Pills */}
      <View className="flex-row mb-3">
        {[
          { key: "all", label: "All" },
          { key: "active", label: "Tracking" },
          { key: "done", label: "Checked Out" },
        ].map((f) => {
          const isActive = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              onPress={() => {
                Haptics.selectionAsync();
                setSelected(null);
                setFilter(f.key as any);
              }}
              className="mr-2 px-3 py-1.5 rounded-full"
              style={{
                backgroundColor: isActive ? COLORS.navy : "#F1F2F7",
              }}
            >
              <Text
                className="text-xs font-semibold"
                style={{ color: isActive ? "#FFFFFF" : COLORS.muted }}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Map Container */}
      <View className="rounded-2xl overflow-hidden" style={{ height: 340 }}>
        {loading ? (
          <View className="flex-1 items-center justify-center bg-slate-100">
            <ActivityIndicator size="large" color={COLORS.purple} />
            <Text className="text-xs mt-2" style={{ color: COLORS.muted }}>
              Loading locations...
            </Text>
          </View>
        ) : errorMsg ? (
          <View className="flex-1 items-center justify-center bg-slate-100 px-6">
            <MapPin size={30} color={COLORS.red} />
            <Text
              className="text-sm font-semibold mt-2 text-center"
              style={{ color: COLORS.text }}
            >
              {errorMsg}
            </Text>
            <TouchableOpacity
              onPress={() => fetchLocations(targetDateISO)}
              className="mt-3 px-4 py-2 rounded-full"
              style={{ backgroundColor: COLORS.navy }}
            >
              <Text className="text-xs font-semibold text-white">Retry</Text>
            </TouchableOpacity>
          </View>
        ) : filteredRecords.length === 0 || !initialCoords ? (
          <View className="flex-1 items-center justify-center bg-slate-100 px-6">
            <MapPin size={30} color={COLORS.purple} />
            <Text
              className="text-sm font-semibold mt-2"
              style={{ color: COLORS.text }}
            >
              No locations found for {formatDateLabel(targetDateISO)}
            </Text>
            <Text
              className="text-xs text-center mt-1"
              style={{ color: COLORS.muted }}
            >
              Employees will appear here after check-in with location enabled.
            </Text>
          </View>
        ) : (
          <MapLibreGL.MapView
            style={{ flex: 1 }}
            mapStyle={OPENFREEMAP_STYLE}
            logoEnabled={false}
            attributionEnabled
          >
            <MapLibreGL.Camera
              ref={cameraRef}
              defaultSettings={{
                centerCoordinate: [
                  initialCoords.longitude,
                  initialCoords.latitude,
                ],
                zoomLevel: 12,
              }}
            />

            {/* Route line for selected employee */}
            {selectedRoute.length > 1 && (
              <MapLibreGL.ShapeSource id="routeSource" shape={routeGeoJson}>
                <MapLibreGL.LineLayer
                  id="routeLine"
                  style={{ lineColor: COLORS.purple, lineWidth: 3 }}
                />
              </MapLibreGL.ShapeSource>
            )}

            {/* Check-In Marker (IN) */}
            {selected && selectedCheckIn && (
              <MapLibreGL.MarkerView
                id="selected-check-in"
                coordinate={[
                  selectedCheckIn.longitude,
                  selectedCheckIn.latitude,
                ]}
              >
                <View
                  className="px-2 py-1 rounded-full border-2 border-white"
                  style={{ backgroundColor: COLORS.green }}
                >
                  <Text className="text-[10px] font-bold text-white">IN</Text>
                </View>
              </MapLibreGL.MarkerView>
            )}

            {/* Check-Out Marker (OUT) */}
            {selected && selectedCheckOut && (
              <MapLibreGL.MarkerView
                id="selected-check-out"
                coordinate={[
                  selectedCheckOut.longitude,
                  selectedCheckOut.latitude,
                ]}
              >
                <View
                  className="px-2 py-1 rounded-full border-2 border-white"
                  style={{ backgroundColor: COLORS.red }}
                >
                  <Text className="text-[10px] font-bold text-white">OUT</Text>
                </View>
              </MapLibreGL.MarkerView>
            )}

            {/* Employee Avatar Markers */}
            {filteredRecords.map((rec) => {
              const coords = getPrimaryLocation(rec);
              if (!coords) return null;
              const borderColor = getMarkerColor(rec);
              const firstName = rec.employee?.name?.split(" ")[0] || "Emp";

              return (
                <MapLibreGL.MarkerView
                  key={rec._id}
                  id={`emp-${rec._id}`}
                  coordinate={[coords.longitude, coords.latitude]}
                >
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSelected(rec);
                    }}
                    className="items-center"
                  >
                    <MarkerAvatar
                      name={rec.employee?.name}
                      profilePicture={rec.employee?.profilePicture}
                      borderColor={borderColor}
                    />
                    <View
                      className="px-1.5 py-0.5 rounded-full mt-0.5"
                      style={{ backgroundColor: COLORS.navy }}
                    >
                      <Text className="text-[10px] font-semibold text-white">
                        {firstName}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </MapLibreGL.MarkerView>
              );
            })}
          </MapLibreGL.MapView>
        )}
      </View>

      {/* Selected Employee Info Card */}
      {selected ? (
        <View
          className="mt-3 p-3.5 rounded-xl"
          style={{ backgroundColor: COLORS.lavender }}
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-bold" style={{ color: COLORS.navy }}>
              {selected.employee?.name || "Employee"}
            </Text>
            <TouchableOpacity onPress={() => setSelected(null)}>
              <X size={18} color={COLORS.muted} />
            </TouchableOpacity>
          </View>

          <View className="flex-row items-center mt-1.5">
            <Clock size={12} color={COLORS.muted} />
            <Text className="text-xs ml-1" style={{ color: COLORS.muted }}>
              Last update:{" "}
              {formatTime(
                selected.lastLocationUpdate || selected.location?.capturedAt
              )}
              {selected.locationHistory?.length
                ? ` • ${selected.locationHistory.length} pts`
                : ""}
            </Text>
          </View>

          {selectedCheckIn ? (
            <View className="mt-2 pt-2 border-t border-indigo-100">
              <Text
                className="text-xs font-bold"
                style={{ color: COLORS.green }}
              >
                Check-In:{" "}
                {selected.checkInTime || formatTime(selectedCheckIn.capturedAt)}
              </Text>
              {selectedCheckIn.address ? (
                <Text
                  className="text-xs mt-0.5"
                  style={{ color: COLORS.text }}
                  numberOfLines={1}
                >
                  {selectedCheckIn.address}
                </Text>
              ) : null}
            </View>
          ) : null}

          {selectedCheckOut ? (
            <View className="mt-2 pt-2 border-t border-indigo-100">
              <Text
                className="text-xs font-bold"
                style={{ color: COLORS.red }}
              >
                Check-Out:{" "}
                {selected.checkOutTime ||
                  formatTime(selectedCheckOut.capturedAt)}
              </Text>
              {selectedCheckOut.address ? (
                <Text
                  className="text-xs mt-0.5"
                  style={{ color: COLORS.text }}
                  numberOfLines={1}
                >
                  {selectedCheckOut.address}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}