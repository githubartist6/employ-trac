import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
  Linking,
  RefreshControl,
  Animated,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Minus,
  Navigation,
  Route,
  LogIn,
  LogOut,
  Timer,
  ExternalLink,
  Compass,
  Radio,
} from "lucide-react-native";
import MapLibreGL from "@maplibre/maplibre-react-native";
import { useNavigation, useRoute, RouteProp } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { RootStackParamList } from "../navigation/AppNavigator";

MapLibreGL.setAccessToken(null);

const API_URL = "https://employ-trac.onrender.com";
const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";

interface LocationItem {
  latitude: number;
  longitude: number;
  address?: string;
  accuracy?: number;
  capturedAt?: string;
  receivedAt?: string;
}

interface EmployeeInfo {
  _id: string;
  name: string;
  email: string;
  profilePicture?: string;
}

interface AttendanceRecord {
  _id: string;
  employee: EmployeeInfo;
  date: string;
  checkInTime: string;
  checkOutTime: string;
  location?: LocationItem | null;
  locationHistory?: LocationItem[];
  checkInLocation?: LocationItem | null;
  checkOutLocation?: LocationItem | null;
  trackingActive?: boolean;
  trackingStartedAt?: string;
  trackingStoppedAt?: string;
  lastLocationUpdate?: string;
  totalHours: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface TimelineLocation {
  id: string;
  title: string;
  location: LocationItem;
  type: "checkin" | "update" | "checkout" | "latest";
}

const DEFAULT_PROFILE_IMAGE =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300";

const softHaptic = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

const isValidLocation = (location: any): boolean => {
  if (!location || typeof location !== "object") return false;
  const latitude = Number(location.latitude ?? location.lat);
  const longitude = Number(location.longitude ?? location.lng);
  if (location.latitude == null && location.lat == null) return false;
  if (location.longitude == null && location.lng == null) return false;
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 &&
    Math.abs(longitude) <= 180
  );
};

const normalizeLocation = (location: any): LocationItem | null => {
  if (!isValidLocation(location)) return null;
  return {
    latitude: Number(location.latitude ?? location.lat),
    longitude: Number(location.longitude ?? location.lng),
    address: location.address || "",
    accuracy:
      typeof location.accuracy === "number" ? location.accuracy : undefined,
    capturedAt: location.capturedAt || location.timestamp || "",
    receivedAt: location.receivedAt || "",
  };
};

const getLocationTimestamp = (location: LocationItem): string =>
  location.capturedAt || location.receivedAt || "";

const calculateDistanceKm = (points: TimelineLocation[]): number => {
  if (points.length < 2) return 0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  let total = 0;

  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1].location;
    const curr = points[i].location;
    const R = 6371;
    const dLat = toRad(curr.latitude - prev.latitude);
    const dLon = toRad(curr.longitude - prev.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(prev.latitude)) *
        Math.cos(toRad(curr.latitude)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    total += R * c;
  }

  return total;
};

const formatTime = (timeString?: string) => {
  if (!timeString) return "N/A";
  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(timeString)) {
    const [hours, minutes, seconds = 0] = timeString.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, seconds, 0);
    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  }
  const date = new Date(timeString);
  if (Number.isNaN(date.getTime())) return timeString;
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

const formatLocationDate = (date?: string) => {
  if (!date) return "Time unavailable";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "Time unavailable";
  return parsedDate.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const formatAttendanceDate = (date?: string) => {
  if (!date) return "N/A";
  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) return "N/A";
  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getStatusBadgeClasses = (status?: string) => {
  switch (status?.toLowerCase()) {
    case "present":
      return {
        container: "bg-emerald-50 border-emerald-200",
        text: "text-emerald-700",
        label: "Present",
      };
    case "absent":
      return {
        container: "bg-red-50 border-red-200",
        text: "text-red-700",
        label: "Absent",
      };
    case "late":
      return {
        container: "bg-amber-50 border-amber-200",
        text: "text-amber-700",
        label: "Late",
      };
    case "half-day":
      return {
        container: "bg-[#EEF0FF] border-[#D8D0F7]",
        text: "text-[#6B4BDB]",
        label: "Half Day",
      };
    default:
      return {
        container: "bg-[#EEF0FF] border-[#D8D0F7]",
        text: "text-[#263B80]",
        label: status
          ? status.charAt(0).toUpperCase() + status.slice(1)
          : "Unknown",
      };
  }
};

const SkeletonBox = ({ className = "" }: { className?: string }) => {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.92,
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
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{ opacity: pulse }}
      className={`bg-[#E5E0FF] rounded-xl ${className}`}
    />
  );
};

const DetailSkeleton = () => (
  <SafeAreaView className="flex-1 bg-[#F5F3FF]" edges={["top"]}>
    <View className="bg-[#7B61FF] px-4 py-4 rounded-b-3xl">
      <View className="flex-row items-center justify-between">
        <SkeletonBox className="w-10 h-10 bg-white/30" />
        <SkeletonBox className="w-40 h-6 bg-white/30" />
        <SkeletonBox className="w-20 h-7 rounded-full bg-white/30" />
      </View>
    </View>
    <View className="p-4 gap-4">
      <View className="bg-white rounded-2xl p-4 border border-[#E5E0FF] gap-4">
        <View className="flex-row items-center">
          <SkeletonBox className="w-14 h-14 rounded-full" />
          <View className="ml-3 flex-1 gap-2">
            <SkeletonBox className="w-36 h-5" />
            <SkeletonBox className="w-48 h-3" />
          </View>
        </View>
        <View className="flex-row gap-3">
          <SkeletonBox className="flex-1 h-16" />
          <SkeletonBox className="flex-1 h-16" />
          <SkeletonBox className="flex-1 h-16" />
        </View>
      </View>
      <View className="bg-white rounded-2xl overflow-hidden border border-[#E5E0FF]">
        <SkeletonBox className="w-full h-32 rounded-none" />
        <View className="p-4 gap-3">
          <SkeletonBox className="w-full h-64" />
          <SkeletonBox className="w-full h-20" />
          <SkeletonBox className="w-full h-20" />
        </View>
      </View>
    </View>
  </SafeAreaView>
);

const AttendanceDetailScreen = () => {
  const navigation = useNavigation();
  const cameraRef = useRef<MapLibreGL.Camera | null>(null);
  const route =
    useRoute<RouteProp<RootStackParamList, "AttendanceDetail">>();

  const params = route.params as { attendanceId?: string } | undefined;
  const attendanceId = params?.attendanceId;

  const [attendance, setAttendance] = useState<AttendanceRecord | null>(null);
  const [attendanceList, setAttendanceList] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isListView, setIsListView] = useState(false);
  const [selectedPointId, setSelectedPointId] = useState<string | null>(null);

  const fetchAttendanceDetail = useCallback(async () => {
    try {
      if (!attendanceId) throw new Error("Attendance ID is missing.");
      const token = await AsyncStorage.getItem("token");
      if (!token) throw new Error("Authentication token not found.");

      const response = await fetch(`${API_URL}/attendance/${attendanceId}`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const responseText = await response.text();
      let body;
      try {
        body = JSON.parse(responseText);
      } catch {
        throw new Error("Invalid server response.");
      }

      if (!response.ok) {
        throw new Error(body?.message || `Request failed: ${response.status}`);
      }
      if (!body?.success || !body?.data) {
        throw new Error(body?.message || "Attendance data not found.");
      }

      setAttendance({ ...body.data });
      setIsListView(false);
    } catch (error) {
      Alert.alert(
        "Attendance Error",
        error instanceof Error
          ? error.message
          : "Unable to load attendance details."
      );
    }
  }, [attendanceId]);

  const fetchAttendanceList = useCallback(async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) throw new Error("Please log in again.");

      const response = await fetch(`${API_URL}/attendance`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const responseText = await response.text();
      let body;
      try {
        body = JSON.parse(responseText);
      } catch {
        throw new Error("Invalid server response.");
      }

      if (!response.ok) {
        throw new Error(body?.message || `Status ${response.status}`);
      }

      if (body?.success && Array.isArray(body.data)) {
        setAttendanceList(body.data);
        setIsListView(true);
      } else {
        throw new Error("Invalid attendance response.");
      }
    } catch (error) {
      Alert.alert(
        "Error",
        error instanceof Error
          ? error.message
          : "Failed to fetch attendance records."
      );
    }
  }, []);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        if (attendanceId) await fetchAttendanceDetail();
        else await fetchAttendanceList();
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [attendanceId, fetchAttendanceDetail, fetchAttendanceList]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  const locationTimeline = useMemo<TimelineLocation[]>(() => {
    if (!attendance) return [];

    const history = (attendance.locationHistory || [])
      .map(normalizeLocation)
      .filter((item): item is LocationItem => item !== null);

    history.sort((a, b) => {
      const timeA = new Date(getLocationTimestamp(a) || 0).getTime();
      const timeB = new Date(getLocationTimestamp(b) || 0).getTime();
      return timeA - timeB;
    });

    const checkIn = normalizeLocation(attendance.checkInLocation);
    const checkout = normalizeLocation(attendance.checkOutLocation);
    const legacyLocation = normalizeLocation(attendance.location);

    const timeline: TimelineLocation[] = [];

    const addPoint = (
      location: LocationItem,
      title: string,
      type: TimelineLocation["type"]
    ) => {
      const exists = timeline.some((item) => {
        const sameCoordinates =
          Math.abs(item.location.latitude - location.latitude) < 0.000001 &&
          Math.abs(item.location.longitude - location.longitude) < 0.000001;
        const oldTime = getLocationTimestamp(item.location);
        const newTime = getLocationTimestamp(location);
        return sameCoordinates && (!oldTime || !newTime || oldTime === newTime);
      });

      if (!exists) {
        timeline.push({
          id: `${type}-${timeline.length}`,
          title,
          location,
          type,
        });
      }
    };

    if (checkIn) addPoint(checkIn, "Check-in Location", "checkin");
    history.forEach((location) =>
      addPoint(location, "Location Update", "update")
    );
    if (checkout) addPoint(checkout, "Check-out Location", "checkout");
    if (timeline.length === 0 && legacyLocation) {
      addPoint(legacyLocation, "Saved Location", "latest");
    }

    timeline.sort((a, b) => {
      const timeA = new Date(getLocationTimestamp(a.location) || 0).getTime();
      const timeB = new Date(getLocationTimestamp(b.location) || 0).getTime();
      return timeA - timeB;
    });

    return timeline;
  }, [attendance]);

  const totalDistanceKm = useMemo(
    () => calculateDistanceKm(locationTimeline),
    [locationTimeline]
  );

  const routeGeoJson = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features:
        locationTimeline.length > 1
          ? [
              {
                type: "Feature" as const,
                properties: {},
                geometry: {
                  type: "LineString" as const,
                  coordinates: locationTimeline.map((item) => [
                    item.location.longitude,
                    item.location.latitude,
                  ]),
                },
              },
            ]
          : [],
    }),
    [locationTimeline]
  );

  const focusOnPoint = (item: TimelineLocation) => {
    softHaptic();
    setSelectedPointId(item.id);
    cameraRef.current?.setCamera({
      centerCoordinate: [item.location.longitude, item.location.latitude],
      zoomLevel: 15,
      animationDuration: 600,
    });
  };

  const fitFullRoute = () => {
    softHaptic();
    if (!cameraRef.current || locationTimeline.length === 0) return;
    if (locationTimeline.length === 1) {
      focusOnPoint(locationTimeline[0]);
      return;
    }
    const lats = locationTimeline.map((p) => p.location.latitude);
    const lngs = locationTimeline.map((p) => p.location.longitude);
    const ne: [number, number] = [Math.max(...lngs), Math.max(...lats)];
    const sw: [number, number] = [Math.min(...lngs), Math.min(...lats)];
    cameraRef.current.fitBounds(ne, sw, [45, 45, 45, 45], 500);
  };

  const openLocationOnMap = async (location: LocationItem) => {
    softHaptic();
    const url =
      `https://www.google.com/maps/search/?api=1&query=` +
      `${location.latitude},${location.longitude}`;
    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open Google Maps.");
    }
  };

  const openFullRoute = async () => {
    softHaptic();
    if (locationTimeline.length < 2) {
      if (locationTimeline[0]) {
        await openLocationOnMap(locationTimeline[0].location);
      }
      return;
    }

    const origin = locationTimeline[0].location;
    const destination =
      locationTimeline[locationTimeline.length - 1].location;
    const waypoints = locationTimeline
      .slice(1, -1)
      .slice(0, 8)
      .map((p) => `${p.location.latitude},${p.location.longitude}`)
      .join("|");

    let url =
      `https://www.google.com/maps/dir/?api=1` +
      `&origin=${origin.latitude},${origin.longitude}` +
      `&destination=${destination.latitude},${destination.longitude}` +
      `&travelmode=driving`;

    if (waypoints) {
      url += `&waypoints=${encodeURIComponent(waypoints)}`;
    }

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert("Error", "Unable to open route in Google Maps.");
    }
  };

  const getStatusIcon = (status: string, size = 16) => {
    switch (status?.toLowerCase()) {
      case "present":
        return <CheckCircle size={size} color="#15803D" />;
      case "absent":
        return <XCircle size={size} color="#B91C1C" />;
      case "late":
        return <AlertTriangle size={size} color="#A16207" />;
      case "half-day":
        return <Minus size={size} color="#6B4BDB" />;
      default:
        return <Clock size={size} color="#263B80" />;
    }
  };

  const renderLocationItem = (item: TimelineLocation, index: number) => {
    const location = item.location;
    const isLast = index === locationTimeline.length - 1;
    const isSelected = selectedPointId === item.id;

    const dotColor =
      item.type === "checkin"
        ? "bg-emerald-600"
        : item.type === "checkout"
          ? "bg-red-600"
          : "bg-[#7B61FF]";

    return (
      <View key={item.id} className="flex-row">
        <View className="items-center mr-3 w-5">
          <View
            className={`w-3.5 h-3.5 rounded-full mt-4 border-2 border-white ${dotColor}`}
          />
          {!isLast && <View className="flex-1 w-0.5 bg-[#D8D0F7] my-1" />}
        </View>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => focusOnPoint(item)}
          className={`flex-1 rounded-2xl p-4 mb-3 border ${
            isSelected
              ? "bg-[#EEF0FF] border-[#7B61FF]"
              : "bg-[#F8F7FF] border-[#E5E0FF]"
          }`}
        >
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-1 pr-2">
              <Text className="text-[#263B80] font-bold text-sm">
                {item.title}
              </Text>
              <Text className="text-gray-500 text-xs mt-0.5">
                Stop {index + 1} •{" "}
                {formatLocationDate(getLocationTimestamp(location))}
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => openLocationOnMap(location)}
              activeOpacity={0.8}
              className="flex-row items-center bg-white px-2.5 py-1.5 rounded-xl border border-[#D8D0F7]"
            >
              <ExternalLink size={13} color="#6B4BDB" />
              <Text className="text-[#6B4BDB] text-xs font-bold ml-1">
                Maps
              </Text>
            </TouchableOpacity>
          </View>

          <Text className="text-gray-700 text-xs leading-5 mb-3">
            {location.address || "Address unavailable"}
          </Text>

          <View className="flex-row bg-white rounded-xl px-3 py-2 border border-[#E5E0FF]">
            <View className="flex-1 mr-2">
              <Text className="text-[#6B4BDB] text-[10px] font-semibold uppercase">
                Coordinates
              </Text>
              <Text className="text-[#263B80] text-xs font-semibold mt-0.5">
                {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
              </Text>
            </View>

            {typeof location.accuracy === "number" && (
              <View>
                <Text className="text-[#6B4BDB] text-[10px] font-semibold uppercase">
                  Accuracy
                </Text>
                <Text className="text-[#263B80] text-xs font-semibold mt-0.5">
                  ±{location.accuracy.toFixed(1)}m
                </Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading) {
    return <DetailSkeleton />;
  }

  if (isListView) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F3FF]" edges={["top"]}>
        <View className="bg-[#7B61FF] px-4 py-4 rounded-b-3xl shadow-md">
          <View className="flex-row items-center">
            <TouchableOpacity
              onPress={() => {
                softHaptic();
                navigation.goBack();
              }}
              className="w-10 h-10 rounded-full bg-white/15 items-center justify-center mr-3"
            >
              <ArrowLeft size={20} color="#FFFFFF" />
            </TouchableOpacity>

            <View className="flex-1">
              <Text className="text-lg font-bold text-white">
                All Attendance Records
              </Text>
              <Text className="text-[#EEF0FF] text-xs mt-0.5">
                {attendanceList.length} total records
              </Text>
            </View>
          </View>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ padding: 16 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadData(true)}
              colors={["#7B61FF"]}
              tintColor="#7B61FF"
            />
          }
        >
          {attendanceList.length === 0 ? (
            <View className="bg-white rounded-2xl border border-[#E5E0FF] p-6 items-center">
              <Calendar size={32} color="#7B61FF" />
              <Text className="text-[#263B80] font-bold mt-3">
                No attendance records found
              </Text>
              <Text className="text-sm text-gray-500 mt-2 text-center">
                Employee check-in records will appear here.
              </Text>
            </View>
          ) : (
            attendanceList.map((item) => {
              const badge = getStatusBadgeClasses(item.status);
              return (
                <TouchableOpacity
                  key={item._id}
                  activeOpacity={0.9}
                  onPress={() => {
                    softHaptic();
                    navigation.navigate(
                      "AttendanceDetail" as never,
                      { attendanceId: item._id } as never
                    );
                  }}
                  className="bg-white rounded-2xl shadow-sm p-4 mb-3 border border-[#E5E0FF]"
                >
                  <View className="flex-row items-center mb-3">
                    <Image
                      source={{
                        uri: item.employee?.profilePicture
                          ? `${API_URL}/${item.employee.profilePicture}`
                          : DEFAULT_PROFILE_IMAGE,
                      }}
                      className="w-12 h-12 rounded-full mr-3 border-2 border-[#EEF0FF]"
                    />

                    <View className="flex-1">
                      <Text className="font-bold text-[#263B80] text-base">
                        {item.employee?.name || "Employee"}
                      </Text>
                      <Text className="text-gray-500 text-xs mt-0.5">
                        {item.employee?.email || ""}
                      </Text>
                    </View>

                    <View
                      className={`px-2.5 py-1 rounded-full border ${badge.container}`}
                    >
                      <Text className={`text-xs font-bold ${badge.text}`}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row bg-[#F5F3FF] rounded-xl p-3 mb-3 border border-[#E5E0FF]">
                    <View className="flex-1">
                      <Text className="text-[#6B4BDB] text-[10px] font-semibold uppercase">
                        Date
                      </Text>
                      <Text className="text-[#263B80] text-xs font-semibold mt-0.5">
                        {formatAttendanceDate(item.date)}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B4BDB] text-[10px] font-semibold uppercase">
                        Check-in
                      </Text>
                      <Text className="text-[#263B80] text-xs font-semibold mt-0.5">
                        {formatTime(item.checkInTime)}
                      </Text>
                    </View>
                    <View className="flex-1">
                      <Text className="text-[#6B4BDB] text-[10px] font-semibold uppercase">
                        Check-out
                      </Text>
                      <Text className="text-[#263B80] text-xs font-semibold mt-0.5">
                        {formatTime(item.checkOutTime)}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text className="text-[#6B4BDB] font-semibold text-xs">
                      View Details & Location Route
                    </Text>
                    <Navigation size={15} color="#6B4BDB" />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (!attendance) {
    return (
      <SafeAreaView className="flex-1 bg-[#F5F3FF] justify-center items-center px-6">
        <View className="w-16 h-16 bg-[#EEF0FF] rounded-full items-center justify-center">
          <Calendar size={30} color="#6B4BDB" />
        </View>
        <Text className="text-[#263B80] font-bold text-lg mt-4">
          Attendance record not found
        </Text>
        <Text className="text-gray-500 text-sm text-center mt-2">
          Unable to load this attendance record.
        </Text>
        <TouchableOpacity
          onPress={() => loadData(true)}
          className="bg-[#7B61FF] px-6 py-3 rounded-xl mt-5"
        >
          <Text className="text-white font-semibold">Try Again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const badge = getStatusBadgeClasses(attendance.status);
  const trackingStatus = attendance.trackingActive
    ? "Active"
    : attendance.checkOutTime
      ? "Completed"
      : "Stopped";

  return (
    <SafeAreaView className="flex-1 bg-[#F5F3FF]" edges={["top"]}>
      <View className="bg-[#7B61FF] px-4 py-4 rounded-b-3xl shadow-md">
        <View className="flex-row items-center">
          <TouchableOpacity
            onPress={() => {
              softHaptic();
              navigation.goBack();
            }}
            className="w-10 h-10 rounded-full bg-white/15 items-center justify-center mr-3"
          >
            <ArrowLeft size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <View className="flex-1">
            <Text className="text-lg font-bold text-white">
              Attendance Details
            </Text>
            <Text className="text-[#EEF0FF] text-xs mt-0.5">
              {formatAttendanceDate(attendance.date)}
            </Text>
          </View>

          <View
            className={`flex-row items-center px-3 py-1.5 rounded-full border ${badge.container}`}
          >
            {getStatusIcon(attendance.status, 14)}
            <Text className={`ml-1.5 text-xs font-bold ${badge.text}`}>
              {badge.label}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={["#7B61FF"]}
            tintColor="#7B61FF"
          />
        }
      >
        <View className="bg-white rounded-2xl shadow-sm border border-[#E5E0FF] p-4 mb-4">
          <View className="flex-row items-center">
            <Image
              source={{
                uri: attendance.employee?.profilePicture
                  ? `${API_URL}/${attendance.employee.profilePicture}`
                  : DEFAULT_PROFILE_IMAGE,
              }}
              className="w-14 h-14 rounded-full mr-3 border-2 border-[#EEF0FF]"
            />

            <View className="flex-1">
              <Text className="text-lg font-bold text-[#263B80]">
                {attendance.employee?.name || "Employee"}
              </Text>
              <Text className="text-sm text-gray-500 mt-0.5">
                {attendance.employee?.email || ""}
              </Text>
            </View>
          </View>

          <View className="flex-row mt-4 pt-4 border-t border-[#EEF0FF]">
            <View className="flex-1 items-center">
              <View className="w-9 h-9 rounded-xl bg-emerald-50 items-center justify-center mb-1.5">
                <LogIn size={16} color="#15803D" />
              </View>
              <Text className="text-gray-400 text-[10px] font-semibold uppercase">
                Check-in
              </Text>
              <Text className="text-[#263B80] text-sm font-bold mt-0.5">
                {formatTime(attendance.checkInTime)}
              </Text>
            </View>

            <View className="w-px bg-[#E5E0FF] my-1" />

            <View className="flex-1 items-center">
              <View className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center mb-1.5">
                <LogOut size={16} color="#B91C1C" />
              </View>
              <Text className="text-gray-400 text-[10px] font-semibold uppercase">
                Check-out
              </Text>
              <Text className="text-[#263B80] text-sm font-bold mt-0.5">
                {formatTime(attendance.checkOutTime)}
              </Text>
            </View>

            <View className="w-px bg-[#E5E0FF] my-1" />

            <View className="flex-1 items-center">
              <View className="w-9 h-9 rounded-xl bg-[#EEF0FF] items-center justify-center mb-1.5">
                <Timer size={16} color="#6B4BDB" />
              </View>
              <Text className="text-gray-400 text-[10px] font-semibold uppercase">
                Duration
              </Text>
              <Text className="text-[#263B80] text-sm font-bold mt-0.5">
                {typeof attendance.totalHours === "number"
                  ? `${attendance.totalHours.toFixed(2)}h`
                  : "N/A"}
              </Text>
            </View>
          </View>
        </View>

        <View className="bg-white rounded-2xl shadow-sm border border-[#E5E0FF] overflow-hidden">
          <View className="bg-[#6B4BDB] p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center flex-1">
                <View className="w-10 h-10 rounded-xl bg-white/20 items-center justify-center">
                  <Compass size={20} color="#FFFFFF" />
                </View>

                <View className="ml-3 flex-1">
                  <Text className="text-white text-lg font-bold">
                    Location Tracking
                  </Text>
                  <Text className="text-[#EEF0FF] text-xs mt-0.5">
                    Recorded GPS route & checkpoints
                  </Text>
                </View>
              </View>

              <View className="flex-row items-center bg-white/15 px-2.5 py-1 rounded-full">
                <Radio
                  size={12}
                  color={attendance.trackingActive ? "#4ADE80" : "#E5E7EB"}
                />
                <Text className="text-white text-xs font-semibold ml-1">
                  {trackingStatus}
                </Text>
              </View>
            </View>

            <View className="flex-row mt-4">
              <View className="flex-1 bg-white/15 rounded-xl p-3 mr-2">
                <Text className="text-[#EEF0FF] text-[10px] font-semibold uppercase">
                  Checkpoints
                </Text>
                <Text className="text-white text-xl font-bold mt-0.5">
                  {locationTimeline.length}
                </Text>
              </View>

              <View className="flex-1 bg-white/15 rounded-xl p-3">
                <Text className="text-[#EEF0FF] text-[10px] font-semibold uppercase">
                  Est. Distance
                </Text>
                <Text className="text-white text-xl font-bold mt-0.5">
                  {totalDistanceKm.toFixed(2)} km
                </Text>
              </View>
            </View>
          </View>

          <View className="p-4">
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center">
                <MapPin size={18} color="#6B4BDB" />
                <Text className="text-[#263B80] font-bold text-sm ml-1.5">
                  Route Map
                </Text>
              </View>

              {locationTimeline.length > 0 && (
                <View className="flex-row gap-2">
                  <TouchableOpacity
                    onPress={fitFullRoute}
                    activeOpacity={0.8}
                    className="flex-row items-center bg-[#EEF0FF] px-3 py-1.5 rounded-xl border border-[#D8D0F7]"
                  >
                    <Route size={13} color="#6B4BDB" />
                    <Text className="text-[#6B4BDB] text-xs font-bold ml-1">
                      Fit
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={openFullRoute}
                    activeOpacity={0.8}
                    className="flex-row items-center bg-[#7B61FF] px-3 py-1.5 rounded-xl"
                  >
                    <Navigation size={13} color="#FFFFFF" />
                    <Text className="text-white text-xs font-bold ml-1">
                      {locationTimeline.length > 1 ? "Open Route" : "Maps"}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {locationTimeline.length > 0 ? (
              <View className="rounded-2xl overflow-hidden border border-[#E5E0FF] mb-3 h-72">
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
                        locationTimeline[0].location.longitude,
                        locationTimeline[0].location.latitude,
                      ],
                      zoomLevel: 14,
                    }}
                  />

                  {locationTimeline.length > 1 && (
                    <MapLibreGL.ShapeSource
                      id="attendanceRouteSource"
                      shape={routeGeoJson}
                    >
                      <MapLibreGL.LineLayer
                        id="attendanceRouteLine"
                        style={{
                          lineColor: "#7B61FF",
                          lineWidth: 4,
                        }}
                      />
                    </MapLibreGL.ShapeSource>
                  )}

                  {locationTimeline.map((item, index) => (
                    <MapLibreGL.MarkerView
                      key={item.id}
                      id={item.id}
                      coordinate={[
                        item.location.longitude,
                        item.location.latitude,
                      ]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => focusOnPoint(item)}
                        style={{
                          backgroundColor:
                            item.type === "checkin"
                              ? "#16A34A"
                              : item.type === "checkout"
                                ? "#DC2626"
                                : "#7B61FF",
                        }}
                        className="px-2 py-1 rounded-full border-2 border-white"
                      >
                        <Text className="text-white text-[10px] font-bold">
                          {index + 1}
                        </Text>
                      </TouchableOpacity>
                    </MapLibreGL.MarkerView>
                  ))}
                </MapLibreGL.MapView>
              </View>
            ) : (
              <View className="bg-[#F5F3FF] rounded-2xl border border-dashed border-[#D8D0F7] p-6 items-center mb-4">
                <View className="w-14 h-14 rounded-full bg-[#EEF0FF] items-center justify-center">
                  <MapPin size={26} color="#6B4BDB" />
                </View>
                <Text className="text-[#263B80] font-bold text-sm mt-3 text-center">
                  No Location Data Available
                </Text>
                <Text className="text-gray-500 text-xs text-center mt-2 leading-5">
                  Location coordinates were not saved for this attendance record.
                </Text>
              </View>
            )}

            {locationTimeline.length > 0 && (
              <View className="flex-row items-center justify-center bg-[#F5F3FF] rounded-xl py-2 px-3 mb-4 border border-[#E5E0FF]">
                <View className="flex-row items-center mr-4">
                  <View className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  <Text className="text-[#263B80] text-xs ml-1.5">Check-in</Text>
                </View>
                <View className="flex-row items-center mr-4">
                  <View className="w-2.5 h-2.5 rounded-full bg-[#7B61FF]" />
                  <Text className="text-[#263B80] text-xs ml-1.5">Updates</Text>
                </View>
                <View className="flex-row items-center">
                  <View className="w-2.5 h-2.5 rounded-full bg-red-600" />
                  <Text className="text-[#263B80] text-xs ml-1.5">Check-out</Text>
                </View>
              </View>
            )}

            {(attendance.trackingStartedAt ||
              attendance.trackingStoppedAt ||
              attendance.lastLocationUpdate) && (
              <View className="bg-[#EEF0FF] rounded-xl p-3 mb-4 border border-[#D8D0F7]">
                <Text className="text-[#6B4BDB] text-[10px] font-bold uppercase mb-2">
                  Tracking Session
                </Text>
                {attendance.trackingStartedAt && (
                  <Text className="text-[#263B80] text-xs mb-1">
                    Started: {formatLocationDate(attendance.trackingStartedAt)}
                  </Text>
                )}
                {attendance.lastLocationUpdate && (
                  <Text className="text-[#263B80] text-xs mb-1">
                    Last Update:{" "}
                    {formatLocationDate(attendance.lastLocationUpdate)}
                  </Text>
                )}
                {attendance.trackingStoppedAt && (
                  <Text className="text-[#263B80] text-xs">
                    Stopped: {formatLocationDate(attendance.trackingStoppedAt)}
                  </Text>
                )}
              </View>
            )}

            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center">
                <Route size={18} color="#6B4BDB" />
                <Text className="text-[#263B80] font-bold text-sm ml-1.5">
                  Location History
                </Text>
              </View>

              <View className="bg-[#EEF0FF] border border-[#D8D0F7] px-2.5 py-1 rounded-full">
                <Text className="text-[#6B4BDB] text-xs font-bold">
                  {locationTimeline.length} Points
                </Text>
              </View>
            </View>

            {locationTimeline.length > 0 ? (
              locationTimeline.map((item, index) =>
                renderLocationItem(item, index)
              )
            ) : (
              <View className="bg-[#F5F3FF] rounded-2xl p-5 items-center border border-[#E5E0FF]">
                <Clock size={24} color="#6B4BDB" />
                <Text className="text-[#263B80] font-semibold text-sm mt-2">
                  No Recorded Location History
                </Text>
                <Text className="text-gray-500 text-xs text-center mt-1">
                  Pull down to refresh when new tracking updates are saved.
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default AttendanceDetailScreen;