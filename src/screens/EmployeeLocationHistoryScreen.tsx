import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Image,
  Linking,
  Alert,
  Animated,
  Modal,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapLibreGL from "@maplibre/maplibre-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation, useRoute } from "@react-navigation/native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Haptics from "expo-haptics";
import {
  ArrowLeft,
  Clock,
  MapPin,
  Navigation,
  RefreshCw,
  Route,
  ExternalLink,
  Share2,
  BarChart3,
  Send,
  Calendar,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
} from "lucide-react-native";

MapLibreGL.setAccessToken(null);

const API_URL = "https://employ-trac.onrender.com";
const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

const PALETTE = {
  primary: "#3B82F6",
  navy: "#263B80",
  purple: "#8B72D8",
  lavender: "#EEF0FF",
  bg: "#F3F6F9",
  card: "#FFFFFF",
  text: "#111827",
  subtext: "#6B7280",
  border: "#E5E7EB",
  green: "#10B981",
  red: "#EF4444",
};

interface LocationPoint {
  id: string;
  type: "check-in" | "check-out" | "tracking" | "latest";
  label: string;
  latitude: number;
  longitude: number;
  address: string;
  timestamp: string;
  dateKey: string;
  accuracy?: number;
}

interface DayGroup {
  dateKey: string;
  checkIn?: LocationPoint;
  checkOut?: LocationPoint;
  latest?: LocationPoint;
  checkInTime?: string;
  checkOutTime?: string;
  totalHours?: number;
  distanceKm: number;
  points: LocationPoint[];
}

const softHaptic = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

const toLocalDateKey = (input?: string | Date) => {
  if (!input) return "";
  const d = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const dateFromKey = (dateKey: string) => {
  if (!dateKey) return new Date();
  const d = new Date(`${dateKey}T00:00:00`);
  return Number.isNaN(d.getTime()) ? new Date() : d;
};

const getTodayDate = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const getOneMonthAgoDate = () => {
  const today = getTodayDate();
  const d = new Date(today);
  d.setMonth(d.getMonth() - 1);
  return d;
};

const clampDateToWindow = (date: Date, minDate: Date, maxDate: Date) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  if (d < minDate) return minDate;
  if (d > maxDate) return maxDate;
  return d;
};

const toCoord = (v: any): number | null => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n !== 0 ? n : null;
};

const haversineKm = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
) => {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const calcTotalDistanceKm = (points: LocationPoint[]) => {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const dist = haversineKm(
      prev.latitude,
      prev.longitude,
      curr.latitude,
      curr.longitude
    );
    if (dist < 250) total += dist;
  }
  return Number(total.toFixed(2));
};

const formatAccuracy = (acc?: number) => {
  if (!acc || !Number.isFinite(acc)) return null;
  return acc >= 1000
    ? `±${(acc / 1000).toFixed(1)}km`
    : `±${Math.round(acc)}m`;
};

const formatTime = (iso?: string) => {
  if (!iso) return "-";
  if (iso.includes("AM") || iso.includes("PM")) return iso;
  if (/^\d{1,2}:\d{2}/.test(iso)) return iso;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
};

const formatDateLabel = (dateKey: string) => {
  if (!dateKey) return "-";
  const d = dateFromKey(dateKey);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};

const SkeletonBox = ({ style }: { style?: any }) => {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.95,
          duration: 650,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 0.45,
          duration: 650,
          useNativeDriver: true,
        }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={[
        {
          backgroundColor: "#E5E7EB",
          borderRadius: 12,
          opacity: pulse,
        },
        style,
      ]}
    />
  );
};

const LocationHistorySkeleton = () => (
  <ScrollView
    style={{ flex: 1, padding: 16 }}
    contentContainerStyle={{ paddingBottom: 32 }}
  >
    <View
      style={{
        backgroundColor: PALETTE.lavender,
        borderRadius: 18,
        padding: 14,
        borderWidth: 1,
        borderColor: "#D8D0F7",
        marginBottom: 12,
        flexDirection: "row",
        alignItems: "center",
      }}
    >
      <SkeletonBox style={{ width: 56, height: 56, borderRadius: 28 }} />
      <View style={{ marginLeft: 12, flex: 1, gap: 8 }}>
        <SkeletonBox style={{ width: "55%", height: 16 }} />
        <SkeletonBox style={{ width: "38%", height: 12 }} />
      </View>
      <SkeletonBox style={{ width: 72, height: 28, borderRadius: 999 }} />
    </View>

    <SkeletonBox
      style={{ width: "100%", height: 48, marginBottom: 14, borderRadius: 14 }}
    />
    <SkeletonBox
      style={{ width: "100%", height: 52, marginBottom: 14, borderRadius: 14 }}
    />
    <SkeletonBox
      style={{ width: "100%", height: 270, marginBottom: 14, borderRadius: 18 }}
    />

    {[1, 2, 3].map((k) => (
      <SkeletonBox
        key={k}
        style={{ width: "100%", height: 84, marginBottom: 10, borderRadius: 14 }}
      />
    ))}
  </ScrollView>
);

export default function EmployeeLocationHistoryScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const cameraRef = useRef<MapLibreGL.Camera | null>(null);

  const params = (route.params as any) || {};
  const employeeId: string | undefined = params.employeeId;
  const employeeName: string = params.employeeName || "Employee";
  const employeePosition: string =
    params.employeePosition || params.position || "";
  const employeeDepartment: string =
    params.employeeDepartment || params.department || "";
  const focusDateParam: string | undefined = params.focusDate;
  const profileUri: string =
    params.profileUri ||
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=60";

  const minAllowedDate = useMemo(() => getOneMonthAgoDate(), []);
  const maxAllowedDate = useMemo(() => getTodayDate(), []);

  const initialDateKey = useMemo(() => {
    const base = focusDateParam ? dateFromKey(focusDateParam) : maxAllowedDate;
    return toLocalDateKey(
      clampDateToWindow(base, minAllowedDate, maxAllowedDate)
    );
  }, [focusDateParam, minAllowedDate, maxAllowedDate]);

  const [records, setRecords] = useState<any[]>(
    Array.isArray(params.attendanceRecords) ? params.attendanceRecords : []
  );
  const recordsLenRef = useRef(records.length);
  recordsLenRef.current = records.length;

  const [loading, setLoading] = useState(records.length === 0);
  const [refreshing, setRefreshing] = useState(false);
  const [pushingReport, setPushingReport] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [range, setRange] = useState<"7d" | "30d" | "all">("7d");
  const [showFilterAndChart, setShowFilterAndChart] = useState(false);
  const [typeFilter, setTypeFilter] = useState<
    "all" | "check-in" | "check-out" | "tracking"
  >("all");
  const [selectedDateKey, setSelectedDateKey] = useState<string>(initialDateKey);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [tempPickerDate, setTempPickerDate] = useState<Date>(
    dateFromKey(initialDateKey)
  );

  // Keep selected date inside [1 month ago, today]
  useEffect(() => {
    const clamped = clampDateToWindow(
      dateFromKey(selectedDateKey),
      minAllowedDate,
      maxAllowedDate
    );
    const clampedKey = toLocalDateKey(clamped);
    if (clampedKey !== selectedDateKey) {
      setSelectedDateKey(clampedKey);
    }
  }, [selectedDateKey, minAllowedDate, maxAllowedDate]);

  const fetchHistory = useCallback(
    async (isPull = false) => {
      try {
        setErrorMsg(null);
        if (isPull) setRefreshing(true);
        else if (recordsLenRef.current === 0) setLoading(true);

        const token = await AsyncStorage.getItem("token");
        if (!token) {
          setErrorMsg("Session expired. Please login again.");
          return;
        }

        const url = employeeId
          ? `${API_URL}/attendance/employee/${employeeId}`
          : `${API_URL}/attendance/my`;

        const res = await fetch(url, {
          headers: {
            Authorization: `Bearer ${token}`,
            "Cache-Control": "no-cache",
          },
          cache: "no-store",
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const json = await res.json();
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
            ? json
            : [];
        setRecords(list);
      } catch (e: any) {
        setErrorMsg(e?.message || "Failed to load location history.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [employeeId]
  );

  useEffect(() => {
    fetchHistory(false);
  }, [fetchHistory]);

  const allDayGroups = useMemo<DayGroup[]>(() => {
    const map = new Map<string, DayGroup>();

    records.forEach((rec: any, recIdx: number) => {
      if (rec?.status === "on_leave") return;
      const dateKey = toLocalDateKey(rec?.date || rec?.createdAt);
      if (!dateKey) return;

      const d = dateFromKey(dateKey);
      if (d < minAllowedDate || d > maxAllowedDate) return;

      const group: DayGroup = map.get(dateKey) || {
        dateKey,
        checkInTime: rec?.checkInTime,
        checkOutTime: rec?.checkOutTime,
        totalHours: rec?.totalHours,
        distanceKm: 0,
        points: [],
      };

      const seen = new Set<string>();

      const addPoint = (
        loc: any,
        type: LocationPoint["type"],
        label: string,
        fallbackTs?: string
      ) => {
        const lat = toCoord(loc?.latitude);
        const lng = toCoord(loc?.longitude);
        if (lat === null || lng === null) return;

        const ts =
          loc?.capturedAt ||
          loc?.receivedAt ||
          fallbackTs ||
          rec?.lastLocationUpdate ||
          rec?.date ||
          "";

        const dedupeKey =
          type === "tracking"
            ? `tracking_${lat.toFixed(5)}_${lng.toFixed(5)}_${ts}`
            : `${type}_${lat.toFixed(5)}_${lng.toFixed(5)}`;
        if (seen.has(dedupeKey)) return;
        seen.add(dedupeKey);

        const pt: LocationPoint = {
          id: `${dateKey}-${type}-${recIdx}-${group.points.length}`,
          type,
          label,
          latitude: lat,
          longitude: lng,
          address: loc?.address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
          timestamp: ts,
          dateKey,
          accuracy:
            typeof loc?.accuracy === "number" ? loc.accuracy : undefined,
        };
        group.points.push(pt);
        if (type === "check-in") group.checkIn = pt;
        if (type === "check-out") group.checkOut = pt;
        if (type === "latest") group.latest = pt;
      };

      addPoint(rec?.checkInLocation, "check-in", "Check-In", rec?.checkInTime);
      if (Array.isArray(rec?.locationHistory)) {
        rec.locationHistory.forEach((pt: any, i: number) =>
          addPoint(pt, "tracking", `Update #${i + 1}`, pt?.capturedAt)
        );
      }
      addPoint(
        rec?.checkOutLocation,
        "check-out",
        "Check-Out",
        rec?.trackingStoppedAt || rec?.checkOutTime
      );
      addPoint(rec?.location, "latest", "Latest", rec?.lastLocationUpdate);

      group.distanceKm = calcTotalDistanceKm(group.points);

      if (group.points.length > 0 || rec?.checkInTime || rec?.checkOutTime) {
        map.set(dateKey, group);
      }
    });

    return Array.from(map.values()).sort((a, b) =>
      b.dateKey.localeCompare(a.dateKey)
    );
  }, [records, minAllowedDate, maxAllowedDate]);

  const dayGroups = useMemo<DayGroup[]>(() => {
    if (range === "all") return allDayGroups;
    const cutoff = new Date(maxAllowedDate);
    cutoff.setDate(cutoff.getDate() - (range === "7d" ? 7 : 30));
    const effectiveCutoff = cutoff < minAllowedDate ? minAllowedDate : cutoff;
    return allDayGroups.filter(
      (g) => dateFromKey(g.dateKey) >= effectiveCutoff
    );
  }, [allDayGroups, range, minAllowedDate, maxAllowedDate]);

  // Live chart synced to selected range filter ("7d" | "30d" | "all")
  const chartSeries = useMemo(() => {
    const byKey = new Map(allDayGroups.map((g) => [g.dateKey, g.distanceKm]));
    let bars: { dateKey: string; shortLabel: string; km: number }[] = [];

    if (range === "7d") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(maxAllowedDate);
        d.setDate(d.getDate() - i);
        const key = toLocalDateKey(d);
        bars.push({
          dateKey: key,
          shortLabel: d.toLocaleDateString("en-IN", { weekday: "short" }),
          km: byKey.get(key) || 0,
        });
      }
    } else if (range === "30d") {
      const spanDays = Math.max(
        1,
        Math.round(
          (maxAllowedDate.getTime() - minAllowedDate.getTime()) /
            (1000 * 60 * 60 * 24)
        )
      );
      for (let i = spanDays; i >= 0; i--) {
        const d = new Date(maxAllowedDate);
        d.setDate(d.getDate() - i);
        const key = toLocalDateKey(d);
        bars.push({
          dateKey: key,
          shortLabel: `${d.getDate()}`,
          km: byKey.get(key) || 0,
        });
      }
    } else {
      bars = [...allDayGroups]
        .reverse()
        .map((g) => {
          const d = dateFromKey(g.dateKey);
          return {
            dateKey: g.dateKey,
            shortLabel: d.toLocaleDateString("en-IN", {
              day: "numeric",
              month: "short",
            }),
            km: g.distanceKm,
          };
        });
    }

    const maxKm = Math.max(...bars.map((x) => x.km), 1);
    const totalKm = Number(bars.reduce((s, x) => s + x.km, 0).toFixed(2));
    return { bars, maxKm, totalKm };
  }, [allDayGroups, range, minAllowedDate, maxAllowedDate]);

  const activeGroup = useMemo(
    () => allDayGroups.find((g) => g.dateKey === selectedDateKey) || null,
    [allDayGroups, selectedDateKey]
  );

  const visiblePoints = useMemo(() => {
    if (!activeGroup) return [];
    if (typeFilter === "all") return activeGroup.points;
    return activeGroup.points.filter((p) => p.type === typeFilter);
  }, [activeGroup, typeFilter]);

  const routeGeoJson = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: "FeatureCollection",
      features:
        visiblePoints.length > 1
          ? [
              {
                type: "Feature",
                properties: {},
                geometry: {
                  type: "LineString",
                  coordinates: visiblePoints.map((p) => [
                    p.longitude,
                    p.latitude,
                  ]),
                },
              },
            ]
          : [],
    }),
    [visiblePoints]
  );

  const canStepPrev = dateFromKey(selectedDateKey) > minAllowedDate;
  const canStepNext = dateFromKey(selectedDateKey) < maxAllowedDate;

  const stepSelectedDate = useCallback(
    (deltaDays: number) => {
      softHaptic();
      const d = dateFromKey(selectedDateKey);
      d.setDate(d.getDate() + deltaDays);
      const clamped = clampDateToWindow(d, minAllowedDate, maxAllowedDate);
      setSelectedDateKey(toLocalDateKey(clamped));
    },
    [selectedDateKey, minAllowedDate, maxAllowedDate]
  );

  const openDatePicker = useCallback(() => {
    softHaptic();
    const clamped = clampDateToWindow(
      dateFromKey(selectedDateKey),
      minAllowedDate,
      maxAllowedDate
    );
    setTempPickerDate(clamped);
    setShowDatePicker(true);
  }, [selectedDateKey, minAllowedDate, maxAllowedDate]);

  const pushFilteredReport = async () => {
    if (pushingReport) return;
    softHaptic();

    try {
      setPushingReport(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Error", "Session expired. Please login again.");
        return;
      }

      const dayKeys = new Set(chartSeries.bars.map((d) => d.dateKey));
      const totalHours = Number(
        allDayGroups
          .filter((g) => dayKeys.has(g.dateKey))
          .reduce((sum, g) => sum + (Number(g.totalHours) || 0), 0)
          .toFixed(2)
      );

      const taskSummary = chartSeries.bars
        .filter((d) => d.km > 0)
        .map((d) => `${d.shortLabel} (${d.dateKey}): ${d.km} km`);

      const payload = {
        employeeId: employeeId || records[0]?.employee,
        date: new Date().toISOString(),
        hoursWorked: totalHours || 0.1,
        tasks:
          taskSummary.length > 0
            ? taskSummary
            : [`${formatDateLabel(selectedDateKey)}: 0 km`],
        notes: `${range.toUpperCase()} travel report for ${employeeName} — Total: ${chartSeries.totalKm} km, Hours: ${totalHours}h`,
      };

      const res = await fetch(`${API_URL}/daily-report/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      Alert.alert("Success", "Travel report pushed!");
    } catch (e: any) {
      Alert.alert("Error", e?.message || "Failed to push report.");
    } finally {
      setPushingReport(false);
    }
  };

  const focusCoords = useCallback(
    (coords: { latitude: number; longitude: number }[]) => {
      if (!cameraRef.current || coords.length === 0) return;
      if (coords.length === 1) {
        cameraRef.current.setCamera({
          centerCoordinate: [coords[0].longitude, coords[0].latitude],
          zoomLevel: 14,
          animationDuration: 350,
        });
        return;
      }
      const lats = coords.map((c) => c.latitude);
      const lngs = coords.map((c) => c.longitude);
      const ne: [number, number] = [Math.max(...lngs), Math.max(...lats)];
      const sw: [number, number] = [Math.min(...lngs), Math.min(...lats)];
      cameraRef.current.fitBounds(ne, sw, [55, 55, 55, 55], 350);
    },
    []
  );

  useEffect(() => {
    if (visiblePoints.length === 0) return;
    const timer = setTimeout(() => {
      focusCoords(
        visiblePoints.map((p) => ({
          latitude: p.latitude,
          longitude: p.longitude,
        }))
      );
    }, 250);
    return () => clearTimeout(timer);
  }, [visiblePoints, focusCoords]);

  const openInGoogleMaps = async (pt: LocationPoint) => {
    softHaptic();
    const url = `https://www.google.com/maps/search/?api=1&query=${pt.latitude},${pt.longitude}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Could not open Google Maps.");
    }
  };

  const exportDayCsv = async () => {
    softHaptic();
    if (!activeGroup || activeGroup.points.length === 0) {
      Alert.alert("Nothing to export", "No location points for this day.");
      return;
    }
    try {
      const header = "Type,Label,Time,Latitude,Longitude,Accuracy_m,Address\n";
      const rows = activeGroup.points
        .map(
          (p) =>
            `"${p.type}","${p.label}","${formatTime(p.timestamp)}",${p.latitude},${p.longitude},${p.accuracy ?? ""},"${p.address.replace(/"/g, '""')}"`
        )
        .join("\n");
      const fileUri = `${FileSystem.cacheDirectory}location_${employeeName.replace(/\s+/g, "_")}_${activeGroup.dateKey}.csv`;
      await FileSystem.writeAsStringAsync(fileUri, header + rows, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, { mimeType: "text/csv" });
      } else {
        Alert.alert("Saved", `CSV saved at ${fileUri}`);
      }
    } catch (e: any) {
      Alert.alert("Export failed", e?.message || "Unable to share CSV.");
    }
  };

  const chartTitle =
    range === "7d"
      ? "Last 7 Days Travel (km)"
      : range === "30d"
        ? "Last 30 Days Travel (km)"
        : "All Days Travel (km)";

  const checkOutAddress = activeGroup
    ? activeGroup.checkOut?.address ||
      (activeGroup.checkOutTime
        ? activeGroup.latest?.address || "Recorded"
        : "Pending")
    : "Pending";

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: PALETTE.bg }}>
      {/* Header */}
      <View
        style={{
          backgroundColor: PALETTE.card,
          paddingVertical: 12,
          paddingHorizontal: 16,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          borderBottomWidth: 1,
          borderBottomColor: PALETTE.border,
        }}
      >
        <TouchableOpacity
          onPress={() => {
            softHaptic();
            navigation.goBack();
          }}
          style={{ flexDirection: "row", alignItems: "center" }}
        >
          <ArrowLeft size={22} color={PALETTE.primary} />
          <Text
            style={{
              color: PALETTE.primary,
              fontWeight: "600",
              marginLeft: 6,
              fontSize: 15,
            }}
          >
            Back
          </Text>
        </TouchableOpacity>

        <View style={{ alignItems: "center" }}>
          <Text style={{ fontSize: 17, fontWeight: "700", color: PALETTE.navy }}>
            Location History
          </Text>
          <Text style={{ fontSize: 12, color: PALETTE.subtext }}>
            {employeeName}
          </Text>
        </View>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <TouchableOpacity
            onPress={pushFilteredReport}
            disabled={pushingReport}
            style={{
              backgroundColor: PALETTE.lavender,
              padding: 8,
              borderRadius: 12,
              opacity: pushingReport ? 0.6 : 1,
            }}
          >
            {pushingReport ? (
              <ActivityIndicator size="small" color={PALETTE.navy} />
            ) : (
              <Send size={18} color={PALETTE.navy} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={exportDayCsv}
            style={{
              backgroundColor: PALETTE.lavender,
              padding: 8,
              borderRadius: 12,
            }}
          >
            <Share2 size={18} color={PALETTE.navy} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              softHaptic();
              fetchHistory(true);
            }}
            style={{
              backgroundColor: PALETTE.lavender,
              padding: 8,
              borderRadius: 12,
            }}
          >
            <RefreshCw size={18} color={PALETTE.purple} />
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <LocationHistorySkeleton />
      ) : (
        <ScrollView
          style={{ flex: 1, padding: 16 }}
          contentContainerStyle={{ paddingBottom: 32 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchHistory(true)}
            />
          }
        >
          {/* Employee Hero Card (Lavender / Purple) */}
          <View
            style={{
              backgroundColor: PALETTE.lavender,
              borderRadius: 18,
              padding: 14,
              borderWidth: 1,
              borderColor: "#D8D0F7",
              marginBottom: 10,
              flexDirection: "row",
              alignItems: "center",
            }}
          >
            <Image
              source={{ uri: profileUri }}
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                borderWidth: 2,
                borderColor: PALETTE.purple,
              }}
            />
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text
                style={{
                  fontSize: 16,
                  fontWeight: "700",
                  color: PALETTE.navy,
                }}
                numberOfLines={1}
              >
                {employeeName}
              </Text>
              {employeePosition || employeeDepartment ? (
                <Text
                  style={{ fontSize: 12, color: "#4B5563", marginTop: 2 }}
                  numberOfLines={1}
                >
                  {[employeePosition, employeeDepartment]
                    .filter(Boolean)
                    .join(" • ")}
                </Text>
              ) : (
                <Text
                  style={{ fontSize: 12, color: "#4B5563", marginTop: 2 }}
                >
                  {formatDateLabel(selectedDateKey)}
                </Text>
              )}
            </View>
            <View
              style={{
                backgroundColor: PALETTE.card,
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: "#D8D0F7",
              }}
            >
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: PALETTE.purple,
                }}
              >
                {activeGroup ? `${activeGroup.distanceKm} km` : "0 km"}
              </Text>
            </View>
          </View>

          {/* Rectangular Button below Profile to open/close Filter & Live Chart */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => {
              softHaptic();
              setShowFilterAndChart((prev) => !prev);
            }}
            style={{
              backgroundColor: showFilterAndChart ? PALETTE.navy : PALETTE.card,
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 14,
              borderWidth: 1,
              borderColor: showFilterAndChart ? PALETTE.navy : PALETTE.border,
              marginBottom: 14,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <SlidersHorizontal
                size={16}
                color={showFilterAndChart ? "#FFFFFF" : PALETTE.purple}
              />
              <Text
                style={{
                  marginLeft: 8,
                  fontSize: 13,
                  fontWeight: "700",
                  color: showFilterAndChart ? "#FFFFFF" : PALETTE.navy,
                }}
              >
                Filters & Travel Chart ({range.toUpperCase()})
              </Text>
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text
                style={{
                  fontSize: 11,
                  fontWeight: "700",
                  color: showFilterAndChart ? "#DBEAFE" : PALETTE.subtext,
                }}
              >
                {chartSeries.totalKm} km
              </Text>
              {showFilterAndChart ? (
                <ChevronUp size={18} color="#FFFFFF" />
              ) : (
                <ChevronDown size={18} color={PALETTE.navy} />
              )}
            </View>
          </TouchableOpacity>

          {errorMsg && (
            <TouchableOpacity
              onPress={() => {
                softHaptic();
                fetchHistory(true);
              }}
              style={{
                backgroundColor: "#FEF2F2",
                borderColor: "#FECACA",
                borderWidth: 1,
                borderRadius: 12,
                padding: 12,
                marginBottom: 12,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <Text
                style={{ color: PALETTE.red, fontSize: 12, fontWeight: "600" }}
              >
                {errorMsg}
              </Text>
              <Text
                style={{
                  color: PALETTE.primary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                Retry
              </Text>
            </TouchableOpacity>
          )}

          {/* Collapsible Range Pills + Dynamic Travel KM Graph */}
          {showFilterAndChart && (
            <>
              <View style={{ flexDirection: "row", marginBottom: 12 }}>
                {[
                  { key: "7d", label: "Last 7 Days" },
                  { key: "30d", label: "Last 30 Days" },
                  { key: "all", label: "All Days" },
                ].map((item) => {
                  const active = range === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      onPress={() => {
                        softHaptic();
                        setRange(item.key as any);
                      }}
                      style={{
                        marginRight: 8,
                        paddingHorizontal: 14,
                        paddingVertical: 7,
                        borderRadius: 999,
                        backgroundColor: active ? PALETTE.navy : PALETTE.card,
                        borderWidth: 1,
                        borderColor: active ? PALETTE.navy : PALETTE.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: "700",
                          color: active ? "#FFFFFF" : PALETTE.subtext,
                        }}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View
                style={{
                  backgroundColor: PALETTE.card,
                  borderRadius: 18,
                  padding: 14,
                  borderWidth: 1,
                  borderColor: PALETTE.border,
                  marginBottom: 14,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <BarChart3 size={18} color={PALETTE.purple} />
                    <Text
                      style={{
                        marginLeft: 8,
                        fontSize: 14,
                        fontWeight: "700",
                        color: PALETTE.navy,
                      }}
                    >
                      {chartTitle}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "700",
                      color: PALETTE.primary,
                    }}
                  >
                    Total: {chartSeries.totalKm} km
                  </Text>
                </View>

                <ScrollView
                  horizontal={range !== "7d"}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    flexGrow: 1,
                    flexDirection: "row",
                    alignItems: "flex-end",
                    justifyContent: "space-between",
                    height: 115,
                    paddingTop: 14,
                  }}
                >
                  {chartSeries.bars.map((d) => {
                    const selected = d.dateKey === selectedDateKey;
                    const heightPct = Math.max(
                      6,
                      Math.round((d.km / chartSeries.maxKm) * 82)
                    );
                    return (
                      <TouchableOpacity
                        key={d.dateKey}
                        onPress={() => {
                          softHaptic();
                          setSelectedDateKey(d.dateKey);
                        }}
                        style={{
                          alignItems: "center",
                          flex: range === "7d" ? 1 : undefined,
                          width: range === "7d" ? undefined : 38,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: "700",
                            color: PALETTE.subtext,
                            marginBottom: 4,
                          }}
                        >
                          {d.km > 0 ? d.km : ""}
                        </Text>
                        <View
                          style={{
                            width: range === "30d" ? 12 : 18,
                            height: heightPct,
                            borderRadius: 6,
                            backgroundColor:
                              d.km === 0
                                ? "#E5E7EB"
                                : selected
                                  ? PALETTE.purple
                                  : PALETTE.primary,
                          }}
                        />
                        <Text
                          style={{
                            fontSize: 10,
                            fontWeight: selected ? "700" : "500",
                            color: selected ? PALETTE.navy : PALETTE.subtext,
                            marginTop: 6,
                          }}
                        >
                          {d.shortLabel}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            </>
          )}

          {/* Single-Date Selector Bar (1 Month back -> Today) */}
          <View
            style={{
              backgroundColor: PALETTE.card,
              borderRadius: 14,
              padding: 10,
              borderWidth: 1,
              borderColor: PALETTE.border,
              marginBottom: 12,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <TouchableOpacity
              disabled={!canStepPrev}
              onPress={() => stepSelectedDate(-1)}
              style={{
                backgroundColor: PALETTE.lavender,
                padding: 8,
                borderRadius: 10,
                opacity: canStepPrev ? 1 : 0.4,
              }}
            >
              <ChevronLeft size={18} color={PALETTE.navy} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={openDatePicker}
              style={{
                flexDirection: "row",
                alignItems: "center",
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Calendar size={16} color={PALETTE.purple} />
              <Text
                style={{
                  marginLeft: 8,
                  fontSize: 14,
                  fontWeight: "700",
                  color: PALETTE.navy,
                }}
              >
                {formatDateLabel(selectedDateKey)}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              disabled={!canStepNext}
              onPress={() => stepSelectedDate(1)}
              style={{
                backgroundColor: PALETTE.lavender,
                padding: 8,
                borderRadius: 10,
                opacity: canStepNext ? 1 : 0.4,
              }}
            >
              <ChevronRight size={18} color={PALETTE.navy} />
            </TouchableOpacity>
          </View>

          {/* Quick Day Chips */}
          {dayGroups.length > 0 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={{ marginBottom: 12 }}
            >
              {dayGroups.map((g) => {
                const selected = g.dateKey === selectedDateKey;
                return (
                  <TouchableOpacity
                    key={g.dateKey}
                    onPress={() => {
                      softHaptic();
                      setSelectedDateKey(g.dateKey);
                    }}
                    style={{
                      marginRight: 8,
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: 12,
                      backgroundColor: selected
                        ? PALETTE.primary
                        : PALETTE.card,
                      borderWidth: 1,
                      borderColor: selected ? PALETTE.primary : PALETTE.border,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: selected ? "#FFFFFF" : PALETTE.text,
                      }}
                    >
                      {formatDateLabel(g.dateKey)}
                    </Text>
                    <Text
                      style={{
                        fontSize: 10,
                        color: selected ? "#DBEAFE" : PALETTE.subtext,
                        marginTop: 2,
                      }}
                    >
                      {g.distanceKm} km • {g.points.length} pts
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {/* Map Card */}
          <View
            style={{
              backgroundColor: PALETTE.card,
              borderRadius: 18,
              overflow: "hidden",
              borderWidth: 1,
              borderColor: PALETTE.border,
              marginBottom: 14,
              height: 270,
            }}
          >
            {visiblePoints.length > 0 ? (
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
                      visiblePoints[0].longitude,
                      visiblePoints[0].latitude,
                    ],
                    zoomLevel: 13,
                  }}
                />

                {visiblePoints.length > 1 && (
                  <MapLibreGL.ShapeSource
                    id="historyRoute"
                    shape={routeGeoJson}
                  >
                    <MapLibreGL.LineLayer
                      id="historyRouteLine"
                      style={{
                        lineColor: PALETTE.purple,
                        lineWidth: 3.5,
                      }}
                    />
                  </MapLibreGL.ShapeSource>
                )}

                {visiblePoints.map((pt) => {
                  const color =
                    pt.type === "check-in"
                      ? PALETTE.green
                      : pt.type === "check-out"
                        ? PALETTE.red
                        : PALETTE.purple;
                  return (
                    <MapLibreGL.MarkerView
                      key={pt.id}
                      id={pt.id}
                      coordinate={[pt.longitude, pt.latitude]}
                    >
                      <View style={{ alignItems: "center" }}>
                        <View
                          style={{
                            width: 38,
                            height: 38,
                            borderRadius: 19,
                            backgroundColor: "#FFFFFF",
                            borderWidth: 2.5,
                            borderColor: color,
                            padding: 2,
                          }}
                        >
                          <Image
                            source={{ uri: profileUri }}
                            style={{
                              width: "100%",
                              height: "100%",
                              borderRadius: 16,
                            }}
                          />
                        </View>
                        <View
                          style={{
                            marginTop: -6,
                            backgroundColor: color,
                            paddingHorizontal: 6,
                            paddingVertical: 1,
                            borderRadius: 999,
                            borderWidth: 1.5,
                            borderColor: "#FFFFFF",
                          }}
                        >
                          <Text
                            style={{
                              color: "#FFFFFF",
                              fontSize: 9,
                              fontWeight: "700",
                            }}
                          >
                            {pt.type === "check-in"
                              ? "IN"
                              : pt.type === "check-out"
                                ? "OUT"
                                : "PT"}
                          </Text>
                        </View>
                      </View>
                    </MapLibreGL.MarkerView>
                  );
                })}
              </MapLibreGL.MapView>
            ) : (
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  padding: 20,
                }}
              >
                <MapPin size={28} color={PALETTE.purple} />
                <Text
                  style={{
                    marginTop: 8,
                    fontWeight: "700",
                    color: PALETTE.text,
                  }}
                >
                  No GPS points for {formatDateLabel(selectedDateKey)}
                </Text>
              </View>
            )}

            {visiblePoints.length > 0 && (
              <TouchableOpacity
                onPress={() => {
                  softHaptic();
                  focusCoords(
                    visiblePoints.map((p) => ({
                      latitude: p.latitude,
                      longitude: p.longitude,
                    }))
                  );
                }}
                style={{
                  position: "absolute",
                  bottom: 12,
                  right: 12,
                  backgroundColor: "#FFFFFF",
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 999,
                  flexDirection: "row",
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: PALETTE.border,
                }}
              >
                <Route size={13} color={PALETTE.navy} />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: "700",
                    color: PALETTE.navy,
                    marginLeft: 4,
                  }}
                >
                  Fit Trail
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Day Summary */}
          {activeGroup && (
            <View
              style={{
                backgroundColor: PALETTE.lavender,
                borderRadius: 16,
                padding: 14,
                marginBottom: 14,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  marginBottom: 6,
                }}
              >
                <Text
                  style={{
                    fontSize: 14,
                    fontWeight: "700",
                    color: PALETTE.navy,
                  }}
                >
                  {formatDateLabel(activeGroup.dateKey)}
                </Text>
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "700",
                    color: PALETTE.purple,
                  }}
                >
                  {activeGroup.distanceKm} km • {activeGroup.totalHours || 0}h
                </Text>
              </View>
              <Text style={{ fontSize: 12, color: PALETTE.green }}>
                Check-In: {formatTime(activeGroup.checkInTime)} •{" "}
                {activeGroup.checkIn?.address || "Not captured"}
              </Text>
              <Text
                style={{ fontSize: 12, color: PALETTE.red, marginTop: 4 }}
              >
                Check-Out: {formatTime(activeGroup.checkOutTime)} •{" "}
                {checkOutAddress}
              </Text>
            </View>
          )}

          {/* Type Filter */}
          <View style={{ flexDirection: "row", marginBottom: 12 }}>
            {[
              { key: "all", label: "All" },
              { key: "check-in", label: "Check-In" },
              { key: "check-out", label: "Check-Out" },
              { key: "tracking", label: "Trail" },
            ].map((f) => {
              const active = typeFilter === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  onPress={() => {
                    softHaptic();
                    setTypeFilter(f.key as any);
                  }}
                  style={{
                    marginRight: 8,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: active ? PALETTE.primary : PALETTE.card,
                    borderWidth: 1,
                    borderColor: active ? PALETTE.primary : PALETTE.border,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: active ? "#FFFFFF" : PALETTE.subtext,
                    }}
                  >
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Timeline List */}
          {visiblePoints.map((pt) => {
            const color =
              pt.type === "check-in"
                ? PALETTE.green
                : pt.type === "check-out"
                  ? PALETTE.red
                  : PALETTE.purple;
            const accLabel = formatAccuracy(pt.accuracy);

            return (
              <TouchableOpacity
                key={pt.id}
                activeOpacity={0.85}
                onPress={() => {
                  softHaptic();
                  focusCoords([
                    { latitude: pt.latitude, longitude: pt.longitude },
                  ]);
                }}
                style={{
                  backgroundColor: PALETTE.card,
                  borderRadius: 14,
                  padding: 14,
                  marginBottom: 10,
                  borderWidth: 1,
                  borderColor: PALETTE.border,
                  borderLeftWidth: 4,
                  borderLeftColor: color,
                }}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 4,
                  }}
                >
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Navigation size={14} color={color} />
                    <Text
                      style={{
                        marginLeft: 6,
                        fontWeight: "700",
                        color,
                        fontSize: 13,
                      }}
                    >
                      {pt.label}
                    </Text>
                    {accLabel && (
                      <View
                        style={{
                          marginLeft: 8,
                          backgroundColor: "#F3F4F6",
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 6,
                        }}
                      >
                        <Text style={{ fontSize: 10, color: PALETTE.subtext }}>
                          {accLabel}
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Clock size={13} color={PALETTE.subtext} />
                    <Text
                      style={{
                        marginLeft: 4,
                        fontSize: 12,
                        color: PALETTE.subtext,
                      }}
                    >
                      {formatTime(pt.timestamp)}
                    </Text>
                  </View>
                </View>

                <Text style={{ fontSize: 13, color: PALETTE.text }}>
                  {pt.address}
                </Text>

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginTop: 6,
                  }}
                >
                  <Text style={{ fontSize: 11, color: PALETTE.subtext }}>
                    {pt.latitude.toFixed(5)}, {pt.longitude.toFixed(5)}
                  </Text>
                  <TouchableOpacity
                    onPress={() => openInGoogleMaps(pt)}
                    style={{ flexDirection: "row", alignItems: "center" }}
                  >
                    <ExternalLink size={12} color={PALETTE.primary} />
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: "700",
                        color: PALETTE.primary,
                        marginLeft: 4,
                      }}
                    >
                      Maps
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      {/* iOS Date Picker Modal (High-contrast light spinner) */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="slide"
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "rgba(17,24,39,0.5)",
            }}
          >
            <View
              style={{
                backgroundColor: PALETTE.card,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                padding: 18,
                borderTopWidth: 2,
                borderTopColor: PALETTE.purple,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 10,
                }}
              >
                <TouchableOpacity onPress={() => setShowDatePicker(false)}>
                  <Text style={{ color: PALETTE.subtext, fontWeight: "600" }}>
                    Cancel
                  </Text>
                </TouchableOpacity>
                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: PALETTE.navy,
                  }}
                >
                  Select Date
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    softHaptic();
                    const clamped = clampDateToWindow(
                      tempPickerDate,
                      minAllowedDate,
                      maxAllowedDate
                    );
                    setSelectedDateKey(toLocalDateKey(clamped));
                    setShowDatePicker(false);
                  }}
                >
                  <Text style={{ color: PALETTE.primary, fontWeight: "700" }}>
                    Apply
                  </Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={tempPickerDate}
                mode="date"
                display="spinner"
                themeVariant="light"
                textColor={PALETTE.navy}
                minimumDate={minAllowedDate}
                maximumDate={maxAllowedDate}
                onChange={(_, date) => {
                  if (date) {
                    setTempPickerDate(
                      clampDateToWindow(date, minAllowedDate, maxAllowedDate)
                    );
                  }
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Date Picker */}
      {Platform.OS === "android" && showDatePicker && (
        <DateTimePicker
          value={tempPickerDate}
          mode="date"
          display="calendar"
          themeVariant="light"
          minimumDate={minAllowedDate}
          maximumDate={maxAllowedDate}
          onChange={(event, date) => {
            setShowDatePicker(false);
            if (event.type === "set" && date) {
              softHaptic();
              const clamped = clampDateToWindow(
                date,
                minAllowedDate,
                maxAllowedDate
              );
              setSelectedDateKey(toLocalDateKey(clamped));
            }
          }}
        />
      )}
    </SafeAreaView>
  );
}