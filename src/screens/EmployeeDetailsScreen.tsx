import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  FlatList,
  KeyboardTypeOptions,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import MapLibreGL from "@maplibre/maplibre-react-native";

import {
  ArrowLeft,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Building,
  Edit3,
  Save,
  X,
  Clock,
  CalendarDays,
  Navigation,
  Receipt,
  CheckSquare,
  ChevronRight,
  Route,
  User,
  RefreshCw,
} from "lucide-react-native";

import * as ImagePicker from "expo-image-picker";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";

MapLibreGL.setAccessToken(null);

const API_URL = "https://employ-trac.onrender.com";
const OPENFREEMAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const CACHE_PREFIX = "employee_details_cache_";

interface LocationEntry {
  id: string;
  type: "check-in" | "check-out" | "tracking" | "latest";
  label: string;
  latitude: number;
  longitude: number;
  address: string;
  timestamp: string;
  dateKey: string;
}

type SectionName =
  | "attendance"
  | "leaves"
  | "reimbursements"
  | "tasks";

const toLocalDateKey = (input?: string | Date) => {
  if (!input) return "";

  const date = typeof input === "string" ? new Date(input) : input;

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
};

const toCoord = (value: any): number | null => {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

const extractArray = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.data)) return payload.data.data;
  if (Array.isArray(payload?.tasks)) return payload.tasks;
  if (Array.isArray(payload?.items)) return payload.items;

  return [];
};

const safeJson = async (response: Response) => {
  try {
    return await response.json();
  } catch {
    return null;
  }
};

const EmployeeDetailsScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const cameraRef = useRef<MapLibreGL.Camera | null>(null);

  const employeeId = (route.params as any)?.employeeId;
  const cacheKey = `${CACHE_PREFIX}${employeeId || "my_profile"}`;

  const [isEditing, setIsEditing] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [employeeData, setEmployeeData] = useState<any>(null);
  const [originalData, setOriginalData] = useState<any>(null);
  const [selectedImage, setSelectedImage] = useState<any>(null);

  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [recentLeaves, setRecentLeaves] = useState<any[]>([]);
  const [recentReimbursements, setRecentReimbursements] = useState<any[]>([]);
  const [recentTasks, setRecentTasks] = useState<any[]>([]);

  const [sectionErrors, setSectionErrors] = useState<
    Record<SectionName, boolean>
  >({
    attendance: false,
    leaves: false,
    reimbursements: false,
    tasks: false,
  });

  // ----------------------------------------------------
  // CACHE
  // ----------------------------------------------------

  const saveCache = async (key: string, value: any) => {
    try {
      await AsyncStorage.setItem(
        `${cacheKey}_${key}`,
        JSON.stringify(value)
      );
    } catch (error) {
      console.log("Cache save error:", error);
    }
  };

  const restoreCache = async (): Promise<boolean> => {
    try {
      const keys = [
        "profile",
        "attendance",
        "leaves",
        "reimbursements",
        "tasks",
      ];

      const values = await Promise.all(
        keys.map((key) =>
          AsyncStorage.getItem(`${cacheKey}_${key}`)
        )
      );

      let hasCachedProfile = false;

      if (values[0]) {
        const profile = JSON.parse(values[0]);
        setEmployeeData(profile);
        setOriginalData({ ...profile });
        hasCachedProfile = true;
      }

      if (values[1]) {
        setAttendanceData(JSON.parse(values[1]));
      }

      if (values[2]) {
        setRecentLeaves(JSON.parse(values[2]));
      }

      if (values[3]) {
        setRecentReimbursements(JSON.parse(values[3]));
      }

      if (values[4]) {
        setRecentTasks(JSON.parse(values[4]));
      }

      if (hasCachedProfile) {
        setLoading(false);
      }

      return hasCachedProfile;
    } catch (error) {
      console.log("Cache restore error:", error);
      return false;
    }
  };

  // ----------------------------------------------------
  // JWT / ROLE
  // ----------------------------------------------------

  const decodeJWT = (token: string) => {
    try {
      const payload = token.split(".")[1];
      const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");

      const padded = base64.padEnd(
        base64.length + ((4 - (base64.length % 4)) % 4),
        "="
      );

      if (typeof atob === "function") {
        return JSON.parse(atob(padded));
      }

      return null;
    } catch {
      return null;
    }
  };

  const checkUserRole = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        setIsAdmin(false);
        return false;
      }

      const decoded = decodeJWT(token);

      const admin =
        decoded?.role === "admin" ||
        decoded?.role === "superadmin";

      setIsAdmin(admin);

      return admin;
    } catch {
      setIsAdmin(false);
      return false;
    }
  };

  // ----------------------------------------------------
  // ERROR STATE
  // ----------------------------------------------------

  const setSectionError = (
    section: SectionName,
    hasError: boolean
  ) => {
    setSectionErrors((previous) => ({
      ...previous,
      [section]: hasError,
    }));
  };

  // ----------------------------------------------------
  // FETCH EMPLOYEE
  // ----------------------------------------------------

  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const url = employeeId
        ? `${API_URL}/employee/${employeeId}`
        : `${API_URL}/employee/profile`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await safeJson(response);

      if (!response.ok || data?.success === false) {
        throw new Error(
          data?.message || "Unable to load employee details."
        );
      }

      const profile = data?.data || data;

      setEmployeeData(profile);
      setOriginalData({ ...profile });

      await saveCache("profile", profile);
    } catch (error: any) {
      console.error("Employee fetch error:", error);

      if (!employeeData) {
        Alert.alert(
          "Error",
          error?.message || "Failed to load employee data."
        );
      }
    }
  };

  // ----------------------------------------------------
  // FETCH ATTENDANCE + APPROVED LEAVES
  // ----------------------------------------------------

  const fetchAttendanceData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const attendanceUrl = employeeId
        ? `${API_URL}/attendance/employee/${employeeId}`
        : `${API_URL}/attendance/my`;

      const leaveUrl = employeeId
        ? `${API_URL}/leave/all/${employeeId}`
        : `${API_URL}/leave/`;

      const [attendanceResponse, leaveResponse] = await Promise.all([
        fetch(attendanceUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch(leaveUrl, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      const attendanceResult = await safeJson(attendanceResponse);
      const leaveResult = await safeJson(leaveResponse);

      if (!attendanceResponse.ok) {
        throw new Error(
          attendanceResult?.message || "Unable to load attendance."
        );
      }

      let combinedData: any[] = [
        ...extractArray(attendanceResult),
      ];

      if (leaveResponse.ok) {
        extractArray(leaveResult).forEach((leave: any) => {
          if (
            String(leave?.status || "").toLowerCase() !== "approved"
          ) {
            return;
          }

          const start = new Date(leave.startDate);
          const end = new Date(leave.endDate);

          if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
          ) {
            return;
          }

          const cursor = new Date(
            start.getFullYear(),
            start.getMonth(),
            start.getDate()
          );

          const last = new Date(
            end.getFullYear(),
            end.getMonth(),
            end.getDate()
          );

          let guard = 0;

          while (cursor <= last && guard < 366) {
            const key = toLocalDateKey(cursor);

            combinedData.push({
              date: key,
              status: "on_leave",
              leaveType: leave.leaveType,
              _id: `leave-${leave._id || leave.id || "row"}-${key}`,
            });

            cursor.setDate(cursor.getDate() + 1);
            guard++;
          }
        });
      }

      const sortedData = combinedData.sort(
        (a: any, b: any) =>
          new Date(
            b?.date || b?.checkInTime || b?.createdAt || 0
          ).getTime() -
          new Date(
            a?.date || a?.checkInTime || a?.createdAt || 0
          ).getTime()
      );

      setAttendanceData(sortedData);
      setSectionError("attendance", false);

      await saveCache("attendance", sortedData);
    } catch (error) {
      console.error("Error fetching attendance:", error);
      setSectionError("attendance", true);
    }
  };

  // ----------------------------------------------------
  // FETCH RECENT LEAVES
  // ----------------------------------------------------

  const fetchRecentLeaves = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const url = employeeId
        ? `${API_URL}/leave/recent/${employeeId}`
        : `${API_URL}/leave/recent`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await safeJson(response);

      if (!response.ok) {
        throw new Error(data?.message || "Unable to load leaves.");
      }

      const list = extractArray(data).sort(
        (a: any, b: any) =>
          new Date(
            b?.createdAt || b?.startDate || 0
          ).getTime() -
          new Date(
            a?.createdAt || a?.startDate || 0
          ).getTime()
      );

      setRecentLeaves(list);
      setSectionError("leaves", false);

      await saveCache("leaves", list);
    } catch (error) {
      console.error("Error fetching leaves:", error);
      setSectionError("leaves", true);
    }
  };

  // ----------------------------------------------------
  // FETCH REIMBURSEMENTS
  // ----------------------------------------------------

  const fetchReimbursements = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      const url = employeeId
        ? `${API_URL}/reimburse/employee/${employeeId}`
        : `${API_URL}/reimburse/my`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await safeJson(response);

      if (!response.ok) {
        throw new Error(
          data?.message || "Unable to load reimbursements."
        );
      }

      const list = extractArray(data).sort(
        (a: any, b: any) =>
          new Date(
            b?.createdAt || b?.startDate || 0
          ).getTime() -
          new Date(
            a?.createdAt || a?.startDate || 0
          ).getTime()
      );

      const recentList = list.slice(0, 3);

      setRecentReimbursements(recentList);
      setSectionError("reimbursements", false);

      await saveCache("reimbursements", recentList);
    } catch (error) {
      console.error("Error fetching reimbursements:", error);
      setSectionError("reimbursements", true);
    }
  };

  // ----------------------------------------------------
  // FETCH TASKS
  // ----------------------------------------------------

  const fetchTasks = async (adminStatus: boolean) => {
    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        throw new Error("Please login again.");
      }

      let url = "";

      if (!employeeId) {
        url = `${API_URL}/tasks/my`;
      } else if (adminStatus) {
        url = `${API_URL}/tasks/employee/${employeeId}`;
      } else {
        setRecentTasks([]);
        setSectionError("tasks", false);
        return;
      }

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await safeJson(response);

      if (!response.ok) {
        throw new Error(data?.message || "Unable to load tasks.");
      }

      const list = extractArray(data).sort(
        (a: any, b: any) =>
          new Date(
            b?.createdAt || b?.dueDate || 0
          ).getTime() -
          new Date(
            a?.createdAt || a?.dueDate || 0
          ).getTime()
      );

      const recentList = list.slice(0, 3);

      setRecentTasks(recentList);
      setSectionError("tasks", false);

      await saveCache("tasks", recentList);
    } catch (error) {
      console.error("Error fetching tasks:", error);
      setSectionError("tasks", true);
    }
  };

  // ----------------------------------------------------
  // LOAD ALL DATA
  // ----------------------------------------------------

  const loadAllData = async (
    adminStatus: boolean,
    showLoader = true
  ) => {
    if (showLoader) {
      setLoading(true);
    }

    try {
      await Promise.all([
        fetchEmployeeData(),
        fetchAttendanceData(),
        fetchRecentLeaves(),
        fetchReimbursements(),
        fetchTasks(adminStatus),
      ]);
    } finally {
      if (showLoader) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      const hasCache = await restoreCache();

      if (!mounted) return;

      const adminStatus = await checkUserRole();

      if (!mounted) return;

      await loadAllData(adminStatus, !hasCache);
    };

    initialize();

    return () => {
      mounted = false;
    };
  }, [employeeId]);

  const onRefresh = async () => {
    setRefreshing(true);

    try {
      const adminStatus = await checkUserRole();
      await loadAllData(adminStatus, false);
    } finally {
      setRefreshing(false);
    }
  };

  // ----------------------------------------------------
  // TODAY LOCATION ROUTE
  // ----------------------------------------------------

  const todayLocationRoute = useMemo(() => {
    const todayKey = toLocalDateKey(new Date());

    const todayRec = attendanceData.find(
      (rec: any) =>
        rec?.status !== "on_leave" &&
        toLocalDateKey(rec?.date || rec?.createdAt) === todayKey
    );

    const points: LocationEntry[] = [];

    if (!todayRec) {
      return {
        dateKey: todayKey,
        points,
        checkIn: null as LocationEntry | null,
        checkOut: null as LocationEntry | null,
      };
    }

    const pushPoint = (
      loc: any,
      type: LocationEntry["type"],
      label: string,
      fallbackTs?: string
    ) => {
      if (!loc) return;

      const latitude = toCoord(loc.latitude);
      const longitude = toCoord(loc.longitude);

      if (latitude === null || longitude === null) return;

      const timestamp =
        loc.capturedAt ||
        loc.receivedAt ||
        fallbackTs ||
        todayRec?.lastLocationUpdate ||
        todayRec?.date ||
        "";

      points.push({
        id: `${todayKey}-${type}-${points.length}-${latitude.toFixed(4)}`,
        type,
        label,
        latitude,
        longitude,
        address:
          loc.address ||
          `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
        timestamp,
        dateKey: todayKey,
      });
    };

    pushPoint(
      todayRec?.checkInLocation,
      "check-in",
      "Check-In",
      todayRec?.checkInTime
    );

    if (Array.isArray(todayRec?.locationHistory)) {
      todayRec.locationHistory.forEach((point: any, index: number) => {
        pushPoint(
          point,
          "tracking",
          `Trail #${index + 1}`,
          point?.capturedAt
        );
      });
    }

    pushPoint(
      todayRec?.checkOutLocation,
      "check-out",
      "Check-Out",
      todayRec?.checkOutTime
    );

    if (points.length === 0 && todayRec?.location) {
      pushPoint(
        todayRec.location,
        "latest",
        "Latest",
        todayRec?.lastLocationUpdate
      );
    }

    const checkIn =
      points.find((point) => point.type === "check-in") || null;

    const checkOut =
      [...points].reverse().find(
        (point) => point.type === "check-out"
      ) || null;

    return {
      dateKey: todayKey,
      points,
      checkIn,
      checkOut,
    };
  }, [attendanceData]);

  const todayRouteGeoJson = useMemo(
    () => ({
      type: "FeatureCollection" as const,
      features:
        todayLocationRoute.points.length > 1
          ? [
              {
                type: "Feature" as const,
                properties: {},
                geometry: {
                  type: "LineString" as const,
                  coordinates: todayLocationRoute.points.map((point) => [
                    point.longitude,
                    point.latitude,
                  ]),
                },
              },
            ]
          : [],
    }),
    [todayLocationRoute.points]
  );

  // ----------------------------------------------------
  // RECENT LOCATIONS: ONLY TODAY CHECK-IN / CHECK-OUT
  // ----------------------------------------------------

  const recentLocations = useMemo<LocationEntry[]>(() => {
    return todayLocationRoute.points
      .filter(
        (point) =>
          point.type === "check-in" ||
          point.type === "check-out"
      )
      .sort(
        (a, b) =>
          new Date(a.timestamp || 0).getTime() -
          new Date(b.timestamp || 0).getTime()
      );
  }, [todayLocationRoute]);

  // ----------------------------------------------------
  // ATTENDANCE STATISTICS (DEDUPED BY DATE)
  // ----------------------------------------------------

  const attendanceStats = useMemo(() => {
    const byDate = new Map<string, string>();

    attendanceData.forEach((item, index) => {
      const status = String(item?.status || "").toLowerCase();
      const key =
        toLocalDateKey(item?.date || item?.checkInTime || item?.createdAt) ||
        `row-${index}`;

      const existing = byDate.get(key);
      if (!existing) {
        byDate.set(key, status);
        return;
      }

      if (status === "on_leave") {
        byDate.set(key, "on_leave");
      } else if (
        existing !== "on_leave" &&
        (status === "present" || status === "late")
      ) {
        byDate.set(key, status);
      }
    });

    let present = 0;
    let late = 0;
    let absent = 0;
    let onLeave = 0;

    byDate.forEach((status) => {
      if (status === "present") present += 1;
      else if (status === "late") late += 1;
      else if (status === "absent") absent += 1;
      else if (status === "on_leave") onLeave += 1;
    });

    return {
      present,
      late,
      absent,
      onLeave,
    };
  }, [attendanceData]);

  // ----------------------------------------------------
  // MAP FIT
  // ----------------------------------------------------

  const fitTodayRoute = () => {
    if (!cameraRef.current || todayLocationRoute.points.length === 0) {
      return;
    }

    const coordinates = todayLocationRoute.points.map((point) => ({
      latitude: point.latitude,
      longitude: point.longitude,
    }));

    if (coordinates.length === 1) {
      cameraRef.current.setCamera({
        centerCoordinate: [coordinates[0].longitude, coordinates[0].latitude],
        zoomLevel: 14,
        animationDuration: 350,
      });
      return;
    }

    const lats = coordinates.map((c) => c.latitude);
    const lngs = coordinates.map((c) => c.longitude);
    const ne: [number, number] = [Math.max(...lngs), Math.max(...lats)];
    const sw: [number, number] = [Math.min(...lngs), Math.min(...lats)];

    cameraRef.current.fitBounds(ne, sw, [45, 45, 45, 45], 350);
  };

  useEffect(() => {
    if (todayLocationRoute.points.length > 0) {
      const timer = setTimeout(fitTodayRoute, 300);

      return () => clearTimeout(timer);
    }
  }, [todayLocationRoute.points]);

  // ----------------------------------------------------
  // IMAGE PICKER
  // ----------------------------------------------------

  const pickProfileImage = async () => {
    if (!isAdmin || !isEditing) return;

    try {
      const permission =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Permission Required",
          "Please allow gallery access to select a profile picture."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        setSelectedImage(result.assets[0]);
      }
    } catch {
      Alert.alert("Error", "Unable to select image.");
    }
  };

  // ----------------------------------------------------
  // SAVE EMPLOYEE
  // ----------------------------------------------------

  const handleSave = async () => {
    if (saving) return;

    try {
      if (!isAdmin) {
        Alert.alert(
          "Access Denied",
          "Only Admin or Superadmin can edit employee details."
        );
        return;
      }

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Error", "Please login again.");
        return;
      }

      const id = employeeId || employeeData?._id;

      if (!id) {
        Alert.alert("Error", "Employee ID not found.");
        return;
      }

      setSaving(true);

      const formData = new FormData();

      formData.append("name", employeeData?.name || "");
      formData.append("email", employeeData?.email || "");
      formData.append("phone", employeeData?.phone || "");
      formData.append("position", employeeData?.position || "");
      formData.append("department", employeeData?.department || "");
      formData.append("address", employeeData?.address || "");

      if (selectedImage) {
        formData.append(
          "profilePicture",
          {
            uri: selectedImage.uri,
            name: selectedImage.fileName || "profile.jpg",
            type: selectedImage.mimeType || "image/jpeg",
          } as any
        );
      }

      const response = await fetch(`${API_URL}/employee/${id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await safeJson(response);

      if (!response.ok || result?.success === false) {
        throw new Error(
          result?.message || "Failed to update employee."
        );
      }

      const updated = result?.data || employeeData;

      setEmployeeData(updated);
      setOriginalData({ ...updated });
      setSelectedImage(null);
      setIsEditing(false);

      await saveCache("profile", updated);

      Alert.alert(
        "Success",
        "Employee details updated successfully."
      );
    } catch (error: any) {
      Alert.alert(
        "Error",
        error?.message || "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  };

  // ----------------------------------------------------
  // CANCEL / UNSAVED CHANGES
  // ----------------------------------------------------

  const handleCancel = () => {
    if (originalData) {
      setEmployeeData({ ...originalData });
    }

    setSelectedImage(null);
    setIsEditing(false);
  };

  const confirmDiscardChanges = () => {
    Alert.alert(
      "Discard Changes?",
      "You have unsaved changes. Are you sure you want to leave without saving?",
      [
        {
          text: "Keep Editing",
          style: "cancel",
        },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            handleCancel();
            navigation.goBack();
          },
        },
      ]
    );
  };

  const handleBack = () => {
    if (isEditing) {
      confirmDiscardChanges();
      return;
    }

    navigation.goBack();
  };

  const handleInputChange = (field: string, value: string) => {
    setEmployeeData((previous: any) => ({
      ...previous,
      [field]: value,
    }));
  };

  // ----------------------------------------------------
  // CLICKABLE PHONE / EMAIL
  // ----------------------------------------------------

  const handleContact = async (
    type: "phone" | "email",
    value?: string
  ) => {
    const contactValue = String(value || "").trim();

    if (!contactValue) {
      Alert.alert(
        "Unavailable",
        type === "phone"
          ? "Phone number is not available."
          : "Email address is not available."
      );
      return;
    }

    const url =
      type === "phone"
        ? `tel:${contactValue.replace(/[^\d+]/g, "")}`
        : `mailto:${contactValue}`;

    try {
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        "Unable to open",
        type === "phone"
          ? "Could not open the phone dialer."
          : "Could not open the email application."
      );
    }
  };

  // ----------------------------------------------------
  // PROFILE IMAGE
  // ----------------------------------------------------

  const getProfileImage = () => {
    if (selectedImage?.uri) {
      return selectedImage.uri;
    }

    if (employeeData?.profilePicture) {
      const picture = employeeData.profilePicture;

      if (picture.startsWith("http")) {
        return picture;
      }

      return `${API_URL}/${picture.replace(/^\/+/, "")}`;
    }

    return "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60";
  };

  // ----------------------------------------------------
  // STATUS BADGES
  // ----------------------------------------------------

  const getStatusBadgeClass = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "present":
      case "approved":
      case "completed":
        return {
          border: "border-l-blue-500",
          pill: "bg-blue-50",
          text: "text-blue-700",
        };

      case "late":
      case "pending":
        return {
          border: "border-l-amber-400",
          pill: "bg-amber-50",
          text: "text-amber-700",
        };

      case "absent":
      case "rejected":
      case "cancelled":
        return {
          border: "border-l-red-500",
          pill: "bg-red-50",
          text: "text-red-700",
        };

      case "on_leave":
        return {
          border: "border-l-violet-500",
          pill: "bg-violet-50",
          text: "text-violet-700",
        };

      default:
        return {
          border: "border-l-slate-400",
          pill: "bg-slate-100",
          text: "text-slate-600",
        };
    }
  };

  // ----------------------------------------------------
  // DATE / TIME FORMATTERS
  // ----------------------------------------------------

  const formatDateReadable = (iso?: string) => {
    if (!iso) return "-";

    const date = new Date(iso);

    if (Number.isNaN(date.getTime())) {
      return iso;
    }

    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      timeZone: "Asia/Kolkata",
    });
  };

  const formatTimeOnly = (timeStr?: string) => {
    if (!timeStr) return "-";

    if (
      timeStr.includes("AM") ||
      timeStr.includes("PM")
    ) {
      return timeStr;
    }

    if (/^\d{1,2}:\d{2}/.test(timeStr)) {
      const [hourString, minuteString] = timeStr.split(":");

      const hour = parseInt(hourString, 10);
      const minute = parseInt(minuteString, 10);

      const ampm = hour >= 12 ? "PM" : "AM";
      const hour12 = hour % 12 || 12;

      return `${hour12}:${String(minute).padStart(2, "0")} ${ampm}`;
    }

    const date = new Date(timeStr);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    });
  };

  const formatDuration = (
    inTime?: string,
    outTime?: string
  ) => {
    if (!inTime || !outTime) return "-";

    const inDate = new Date(`1970-01-01T${inTime}`);
    const outDate = new Date(`1970-01-01T${outTime}`);

    if (
      Number.isNaN(inDate.getTime()) ||
      Number.isNaN(outDate.getTime())
    ) {
      return "-";
    }

    const difference = Math.max(
      0,
      outDate.getTime() - inDate.getTime()
    );

    const minutes = Math.round(difference / 60000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    return hours > 0
      ? `${hours}h ${remainingMinutes}m`
      : `${remainingMinutes}m`;
  };

  const formatTotalHours = (hours?: number) => {
    if (!hours || hours <= 0) return "-";

    const wholeHours = Math.floor(hours);
    const minutes = Math.round((hours - wholeHours) * 60);

    return wholeHours > 0
      ? `${wholeHours}h ${minutes}m`
      : `${minutes}m`;
  };

  // ----------------------------------------------------
  // EMPLOYEE INFO FIELDS
  // ----------------------------------------------------

  const infoFields: {
    icon: any;
    field: string;
    label: string;
    keyboardType?: KeyboardTypeOptions;
  }[] = [
    {
      icon: MapPin,
      field: "address",
      label: "Address",
    },
  ];

  const targetEmployeeId = employeeId || employeeData?._id;

  // ----------------------------------------------------
  // NAVIGATION HELPERS
  // ----------------------------------------------------

  const openLocationHistory = (focusDate?: string) => {
    (navigation as any).navigate(
      "EmployeeLocationHistoryScreen",
      {
        employeeId: targetEmployeeId,
        employeeName: employeeData?.name || "Employee",
        focusDate: focusDate || todayLocationRoute.dateKey,
        attendanceRecords: attendanceData,
      }
    );
  };

  const openItemDetails = (
    screenName: string,
    item: any
  ) => {
    const id = item?._id || item?.id;

    if (!id) {
      Alert.alert(
        "Details unavailable",
        "Item ID not found."
      );
      return;
    }

    (navigation as any).navigate(screenName, {
      id,
      attendanceId: id,
      leaveId: id,
      reimbursementId: id,
      taskId: id,
      employeeId: targetEmployeeId,
      item,
    });
  };

  const retrySection = async (section: SectionName) => {
    setSectionError(section, false);

    if (section === "attendance") {
      await fetchAttendanceData();
    }

    if (section === "leaves") {
      await fetchRecentLeaves();
    }

    if (section === "reimbursements") {
      await fetchReimbursements();
    }

    if (section === "tasks") {
      await fetchTasks(isAdmin);
    }
  };

  // ----------------------------------------------------
  // SECTION HEADER
  // ----------------------------------------------------

  const renderSectionHeader = (
    title: string,
    icon: React.ReactNode,
    onViewAll?: () => void
  ) => (
    <View className="flex-row items-center justify-between mb-3">
      <View className="flex-row items-center">
        <View className="w-9 h-9 rounded-xl bg-indigo-50 items-center justify-center mr-2.5">
          {icon}
        </View>

        <Text className="text-base font-bold text-slate-900">
          {title}
        </Text>
      </View>

      {onViewAll ? (
        <TouchableOpacity
          onPress={onViewAll}
          className="flex-row items-center bg-indigo-50 px-3 py-1.5 rounded-full"
        >
          <Text className="text-xs font-bold text-blue-600 mr-0.5">
            View All
          </Text>

          <ChevronRight size={14} color="#2563EB" />
        </TouchableOpacity>
      ) : null}
    </View>
  );

  // ----------------------------------------------------
  // SECTION ERROR / RETRY
  // ----------------------------------------------------

  const renderSectionError = (section: SectionName) => {
    if (!sectionErrors[section]) return null;

    return (
      <TouchableOpacity
        onPress={() => retrySection(section)}
        activeOpacity={0.8}
        className="bg-red-50 border border-red-100 rounded-xl px-3 py-3 mb-3 flex-row items-center justify-between"
      >
        <Text className="text-xs font-medium text-red-600">
          Failed to load data
        </Text>

        <View className="flex-row items-center">
          <RefreshCw size={13} color="#2563EB" />

          <Text className="text-xs font-bold text-blue-600 ml-1">
            Retry
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ----------------------------------------------------
  // ATTENDANCE STATISTICS UI
  // ----------------------------------------------------

  const renderAttendanceStatistics = () => {
    const stats = [
      {
        label: "Present",
        value: attendanceStats.present,
        color: "#2563EB",
        background: "#EFF6FF",
      },
      {
        label: "Late",
        value: attendanceStats.late,
        color: "#D97706",
        background: "#FFFBEB",
      },
      {
        label: "Absent",
        value: attendanceStats.absent,
        color: "#DC2626",
        background: "#FEF2F2",
      },
      {
        label: "On Leave",
        value: attendanceStats.onLeave,
        color: "#7C3AED",
        background: "#F5F3FF",
      },
    ];

    return (
      <View className="bg-white rounded-2xl p-4 mb-4 border border-slate-200 shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View>
            <Text className="text-base font-bold text-slate-900">
              Attendance Statistics
            </Text>

            <Text className="text-xs text-slate-500 mt-0.5">
              Unique days across attendance & approved leaves
            </Text>
          </View>

          <View className="w-9 h-9 rounded-xl bg-indigo-50 items-center justify-center">
            <CalendarDays size={18} color="#8B72D8" />
          </View>
        </View>

        <View className="flex-row flex-wrap -mx-1">
          {stats.map((item) => (
            <View
              key={item.label}
              className="w-1/2 px-1 mb-2"
            >
              <View
                style={{
                  backgroundColor: item.background,
                }}
                className="rounded-xl px-3 py-3 border border-slate-100"
              >
                <Text
                  style={{ color: item.color }}
                  className="text-2xl font-bold"
                >
                  {item.value}
                </Text>

                <Text className="text-xs font-semibold text-slate-600 mt-1">
                  {item.label}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    );
  };

  // ----------------------------------------------------
  // LOCATION ITEM
  // ----------------------------------------------------

  const renderLocationItem = ({
    item,
  }: {
    item: LocationEntry;
  }) => {
    const isCheckIn = item.type === "check-in";

    const style = isCheckIn
      ? {
          border: "border-l-blue-500",
          pill: "bg-blue-50",
          text: "text-blue-700",
        }
      : {
          border: "border-l-violet-500",
          pill: "bg-violet-50",
          text: "text-violet-700",
        };

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => openLocationHistory(item.dateKey)}
        className={`bg-slate-50 rounded-xl p-3 mb-2.5 border border-slate-200 border-l-4 ${style.border}`}
      >
        <View className="flex-row items-center justify-between mb-1.5">
          <View className={`px-2.5 py-1 rounded-full ${style.pill}`}>
            <Text className={`text-[11px] font-bold ${style.text}`}>
              {item.label}
            </Text>
          </View>

          <Text className="text-xs font-semibold text-slate-500">
            {formatDateReadable(item.dateKey)}
          </Text>
        </View>

        <Text
          className="text-xs font-semibold text-slate-800"
          numberOfLines={2}
        >
          {item.address}
        </Text>

        <View className="flex-row items-center mt-2">
          <Clock size={12} color="#64748B" />

          <Text className="text-xs text-slate-500 ml-1">
            {formatTimeOnly(item.timestamp)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  // ----------------------------------------------------
  // ATTENDANCE ITEM
  // ----------------------------------------------------

  const renderAttendanceItem = ({
    item,
  }: {
    item: any;
  }) => {
    const badge = getStatusBadgeClass(item.status);

    const displayDate = formatDateReadable(
      item.date || item.checkInTime || item.createdAt
    );

    const checkIn =
      item.checkInTime ||
      item.checkIn ||
      item.inTime ||
      item.check_in;

    const checkOut =
      item.checkOutTime ||
      item.checkOut ||
      item.outTime ||
      item.check_out;

    const totalHours = item.totalHours
      ? formatTotalHours(item.totalHours)
      : formatDuration(checkIn, checkOut);

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          openItemDetails("AttendanceDetail", item)
        }
        className={`bg-white rounded-2xl p-4 mb-3 border border-slate-200 border-l-4 ${badge.border}`}
      >
        <View className="flex-row items-center justify-between mb-2">
          <View className="flex-row items-center">
            <CalendarDays size={15} color="#64748B" />

            <Text className="ml-1.5 text-sm font-bold text-slate-900">
              {displayDate}
            </Text>
          </View>

          <View className={`px-2.5 py-1 rounded-full ${badge.pill}`}>
            <Text className={`text-xs font-bold ${badge.text}`}>
              {item.status === "on_leave"
                ? `Leave (${item.leaveType || "Approved"})`
                : item.status === "present"
                  ? "Present"
                  : item.status === "late"
                    ? "Late"
                    : item.status === "absent"
                      ? "Absent"
                      : "Unknown"}
            </Text>
          </View>
        </View>

        <View className="flex-row flex-wrap items-center justify-between gap-2">
          <View className="flex-row items-center">
            <Clock size={14} color="#64748B" />

            <Text className="ml-1 text-xs font-medium text-slate-700">
              In: {formatTimeOnly(checkIn)}
            </Text>
          </View>

          <View className="flex-row items-center">
            <Clock size={14} color="#64748B" />

            <Text className="ml-1 text-xs font-medium text-slate-700">
              Out: {formatTimeOnly(checkOut)}
            </Text>
          </View>

          <Text className="text-xs font-bold text-[#263B80]">
            Total: {totalHours}
          </Text>
        </View>

        <View className="flex-row items-center justify-end mt-2">
          <Text className="text-xs font-semibold text-blue-600 mr-1">
            View Details
          </Text>

          <ChevronRight size={14} color="#2563EB" />
        </View>
      </TouchableOpacity>
    );
  };

  // ----------------------------------------------------
  // LEAVE ITEM
  // ----------------------------------------------------

  const renderLeaveItem = (item: any) => {
    const badge = getStatusBadgeClass(item?.status);

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => openItemDetails("LeaveDetail", item)}
        className={`bg-white rounded-2xl p-3.5 mb-2.5 border border-slate-200 border-l-4 ${badge.border}`}
      >
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-sm font-bold text-slate-900">
            {item?.leaveType || "Leave"}
          </Text>

          <View className={`px-2 py-0.5 rounded-full ${badge.pill}`}>
            <Text className={`text-xs font-bold ${badge.text}`}>
              {item?.status || "Pending"}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-slate-500">
            {formatDateReadable(item?.startDate)} -{" "}
            {formatDateReadable(item?.endDate)}
          </Text>

          <Text className="text-xs font-bold text-[#263B80]">
            {item?.days || 0} days
          </Text>
        </View>

        <View className="flex-row items-center justify-end mt-2">
          <Text className="text-xs font-semibold text-blue-600 mr-1">
            View Details
          </Text>

          <ChevronRight size={14} color="#2563EB" />
        </View>
      </TouchableOpacity>
    );
  };

  // ----------------------------------------------------
  // REIMBURSEMENT ITEM
  // ----------------------------------------------------

  const renderReimbursementItem = (item: any) => {
    const badge = getStatusBadgeClass(item?.status);

    const amount =
      item?.totalAmount ??
      item?.grandTotal ??
      item?.amount ??
      0;

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          openItemDetails("ReimburseDetail", item)
        }
        className={`bg-white rounded-2xl p-3.5 mb-2.5 border border-slate-200 border-l-4 ${badge.border}`}
      >
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-sm font-bold text-slate-900">
            {item?.title ||
              item?.reimburseType ||
              "Reimbursement"}
          </Text>

          <View className={`px-2 py-0.5 rounded-full ${badge.pill}`}>
            <Text className={`text-xs font-bold ${badge.text}`}>
              {item?.status || "Pending"}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-slate-500">
            {formatDateReadable(
              item?.createdAt || item?.startDate
            )}
          </Text>

          <Text className="text-sm font-bold text-[#263B80]">
            ₹{amount}
          </Text>
        </View>

        <View className="flex-row items-center justify-end mt-2">
          <Text className="text-xs font-semibold text-blue-600 mr-1">
            View Details
          </Text>

          <ChevronRight size={14} color="#2563EB" />
        </View>
      </TouchableOpacity>
    );
  };

  // ----------------------------------------------------
  // TASK ITEM
  // ----------------------------------------------------

  const renderTaskItem = (item: any) => {
    const badge = getStatusBadgeClass(item?.status);

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => openItemDetails("TaskDetail", item)}
        className={`bg-white rounded-2xl p-3.5 mb-2.5 border border-slate-200 border-l-4 ${badge.border}`}
      >
        <View className="flex-row items-center justify-between mb-1">
          <Text className="text-sm font-bold text-slate-900 flex-1 mr-2">
            {item?.title || "Task"}
          </Text>

          <View className={`px-2 py-0.5 rounded-full ${badge.pill}`}>
            <Text className={`text-xs font-bold ${badge.text}`}>
              {item?.status || "Pending"}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between">
          <Text className="text-xs text-slate-500">
            {formatDateReadable(
              item?.createdAt || item?.dueDate
            )}
          </Text>

          <Text className="text-xs font-semibold text-[#7B61FF]">
            {item?.priority || "Normal"}
          </Text>
        </View>

        <View className="flex-row items-center justify-end mt-2">
          <Text className="text-xs font-semibold text-blue-600 mr-1">
            View Details
          </Text>

          <ChevronRight size={14} color="#2563EB" />
        </View>
      </TouchableOpacity>
    );
  };

  // ----------------------------------------------------
  // LOADING STATE
  // ----------------------------------------------------

  if (loading) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        className="flex-1 items-center justify-center bg-[#F5F7FB]"
      >
        <ActivityIndicator size="large" color="#8B72D8" />

        <Text className="mt-3 text-sm text-slate-500">
          Loading employee details...
        </Text>
      </SafeAreaView>
    );
  }

  // ----------------------------------------------------
  // EMPTY PROFILE STATE
  // ----------------------------------------------------

  if (!employeeData) {
    return (
      <SafeAreaView
        edges={["top", "bottom"]}
        className="flex-1 items-center justify-center bg-[#F5F7FB] px-6"
      >
        <View className="w-16 h-16 rounded-2xl bg-indigo-50 items-center justify-center mb-4">
          <User size={28} color="#8B72D8" />
        </View>

        <Text className="text-sm text-slate-600 mb-4 text-center">
          Employee details could not be loaded.
        </Text>

        <TouchableOpacity
          onPress={() => navigation.goBack()}
          className="bg-blue-600 px-5 py-3 rounded-xl"
        >
          <Text className="text-white font-semibold">
            Go Back
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const routeCoords = todayLocationRoute.points.map((point) => ({
    latitude: point.latitude,
    longitude: point.longitude,
  }));

  const profileUri = getProfileImage();

  // ----------------------------------------------------
  // MAIN UI
  // ----------------------------------------------------

  return (
    <SafeAreaView
      edges={["top"]}
      className="flex-1 bg-[#F5F7FB]"
    >
      {/* HEADER */}

      <View className="bg-white px-5 py-3.5 flex-row items-center justify-between border-b border-gray-100">
        <TouchableOpacity
          onPress={handleBack}
          className="flex-row items-center"
        >
          <ArrowLeft size={22} color="#0056B3" />

          <Text className="text-[#0056B3] font-semibold text-base ml-1.5">
            Back
          </Text>
        </TouchableOpacity>

        <Text className="text-lg font-bold text-gray-900">
          Employee Details
        </Text>

        {isAdmin ? (
          <TouchableOpacity
            onPress={() => {
              if (!isEditing) {
                setOriginalData({ ...employeeData });
                setSelectedImage(null);
                setIsEditing(true);
              } else {
                handleCancel();
              }
            }}
            className={`w-10 h-10 rounded-full items-center justify-center ${
              isEditing ? "bg-red-500" : "bg-[#8B72D8]"
            }`}
          >
            {isEditing ? (
              <X size={19} color="#FFFFFF" />
            ) : (
              <Edit3 size={19} color="#FFFFFF" />
            )}
          </TouchableOpacity>
        ) : (
          <View className="w-10 h-10" />
        )}
      </View>

      <ScrollView
        className="flex-1 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 36 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#8B72D8"
          />
        }
      >
        {/* PROFILE HERO CARD (ADMIN SETTINGS STYLE + LAVENDER HERO) */}

        <View className="bg-white rounded-3xl overflow-hidden mb-4 border border-gray-100 shadow-sm">
          <View className="h-24 bg-[#8B72D8]">
            <View className="absolute right-[-20] top-[-35] w-36 h-36 rounded-full bg-white/10" />
            <View className="absolute right-16 top-12 w-16 h-16 rounded-full bg-white/10" />
          </View>

          <View className="px-5 pb-5">
            <View className="flex-row items-end justify-between -mt-11">
              <TouchableOpacity
                activeOpacity={isEditing && isAdmin ? 0.75 : 1}
                disabled={!isEditing || !isAdmin}
                onPress={pickProfileImage}
                className="w-24 h-24 rounded-3xl bg-white p-1.5"
              >
                <Image
                  source={{ uri: profileUri }}
                  className="flex-1 w-full h-full rounded-2xl"
                />
              </TouchableOpacity>

              <View className="bg-blue-50 rounded-full px-3 py-1.5 flex-row items-center mb-2">
                <View className="w-2 h-2 rounded-full bg-blue-600 mr-2" />
                <Text className="text-blue-700 text-xs font-semibold capitalize">
                  {employeeData?.role || "Employee"}
                </Text>
              </View>
            </View>

            {isEditing && isAdmin && (
              <TouchableOpacity
                onPress={pickProfileImage}
                className="mt-2"
              >
                <Text className="text-xs font-semibold text-blue-600">
                  Change Profile Photo
                </Text>
              </TouchableOpacity>
            )}

            <View className="mt-3">
              {isEditing ? (
                <TextInput
                  className="text-xl font-bold text-gray-900 border-b-2 border-[#8B72D8] pb-1 mb-2"
                  value={employeeData?.name || ""}
                  onChangeText={(text) =>
                    handleInputChange("name", text)
                  }
                  placeholder="Name"
                />
              ) : (
                <Text className="text-gray-900 text-xl font-bold">
                  {employeeData?.name || "Employee"}
                </Text>
              )}

              {isEditing ? (
                <TextInput
                  className="text-sm text-gray-500 border-b border-gray-300 pb-1"
                  value={employeeData?.position || ""}
                  onChangeText={(text) =>
                    handleInputChange("position", text)
                  }
                  placeholder="Position"
                />
              ) : (
                <Text className="text-gray-500 text-sm mt-0.5">
                  {employeeData?.position || "Team Member"}
                </Text>
              )}

              <View className="flex-row items-center mt-2">
                <Building size={14} color="#94A3B8" />
                <Text className="text-gray-500 text-sm ml-1.5">
                  {employeeData?.department || "Department"}
                </Text>
              </View>
            </View>

            <View className="flex-row mt-4 pt-4 border-t border-gray-100">
              <TouchableOpacity
                activeOpacity={0.7}
                disabled={isEditing}
                onPress={() =>
                  handleContact("email", employeeData?.email)
                }
                className="flex-1"
              >
                <Mail size={12} color="#9CA3AF" />
                <Text className="text-gray-400 text-sm">Email</Text>
                <Text
                  numberOfLines={1}
                  className="text-blue-600 text-base font-semibold mt-1"
                >
                  {employeeData?.email || "-"}
                </Text>
              </TouchableOpacity>

              <View className="w-px bg-gray-100 mx-3" />

              <TouchableOpacity
                activeOpacity={0.7}
                disabled={isEditing}
                onPress={() =>
                  handleContact("phone", employeeData?.phone)
                }
                className="flex-1"
              >
                <Phone size={12} color="#9CA3AF" />
                <Text className="text-gray-400 text-sm">Phone</Text>
                <Text className="text-blue-600 text-base font-semibold mt-1">
                  {employeeData?.phone || "-"}
                </Text>
              </TouchableOpacity>
            </View>

            <View className="w-full mt-4 pt-4 border-t border-gray-100">
              {infoFields.map(
                ({ icon: Icon, field, label, keyboardType }) => {
                  const value = employeeData?.[field] || "";

                  const isPhone = field === "phone";
                  const isEmail = field === "email";
                  const isClickable = isPhone || isEmail;

                  return (
                    <View
                      key={field}
                      className="flex-row items-center mb-3"
                    >
                      <View className="w-9 h-9 rounded-xl bg-gray-50 items-center justify-center mr-3">
                        <Icon size={17} color="#64748B" />
                      </View>

                      <View className="flex-1">
                        <Text className="text-[11px] font-semibold text-gray-400 mb-0.5">
                          {label}
                        </Text>

                        {isEditing && isAdmin ? (
                          <TextInput
                            className="text-sm text-gray-800 border-b border-gray-300 py-1"
                            value={value}
                            onChangeText={(text) =>
                              handleInputChange(field, text)
                            }
                            keyboardType={keyboardType}
                            placeholder={label}
                            autoCapitalize={
                              isEmail ? "none" : "sentences"
                            }
                          />
                        ) : isClickable ? (
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() =>
                              handleContact(
                                isPhone ? "phone" : "email",
                                value
                              )
                            }
                          >
                            <Text
                              className="text-sm font-semibold text-blue-600"
                              numberOfLines={2}
                            >
                              {value || "-"}
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <Text
                            className="text-sm font-medium text-gray-800"
                            numberOfLines={2}
                          >
                            {value || "-"}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                }
              )}

              <View className="flex-row items-center mt-1">
                <View className="w-9 h-9 rounded-xl bg-gray-50 items-center justify-center mr-3">
                  <Calendar size={17} color="#64748B" />
                </View>

                <View>
                  <Text className="text-[11px] font-semibold text-gray-400">
                    Date of Joining
                  </Text>

                  <Text className="text-sm font-medium text-gray-800">
                    {employeeData?.dateOfJoining
                      ? new Date(
                          employeeData.dateOfJoining
                        ).toLocaleDateString("en-IN")
                      : "-"}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* ATTENDANCE STATISTICS */}

        {renderAttendanceStatistics()}

        {/* RECENT LOCATIONS */}

        <View className="bg-white rounded-2xl p-4 mb-4 border border-slate-200 shadow-sm">
          {renderSectionHeader(
            "Recent Locations",
            <Navigation size={16} color="#8B72D8" />,
            () => openLocationHistory()
          )}

          {/* TODAY MAP */}

          <View className="rounded-2xl overflow-hidden border border-slate-200 mb-3 h-52 bg-slate-100">
            {routeCoords.length > 0 ? (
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
                      routeCoords[0].longitude,
                      routeCoords[0].latitude,
                    ],
                    zoomLevel: 13,
                  }}
                />

                {routeCoords.length > 1 && (
                  <MapLibreGL.ShapeSource
                    id="employeeTodayRoute"
                    shape={todayRouteGeoJson}
                  >
                    <MapLibreGL.LineLayer
                      id="employeeTodayRouteLine"
                      style={{
                        lineColor: "#8B72D8",
                        lineWidth: 3.5,
                      }}
                    />
                  </MapLibreGL.ShapeSource>
                )}

                {todayLocationRoute.points.map((point, index) => {
                  const isIn = point.type === "check-in";
                  const isOut = point.type === "check-out";

                  const ringColor = isIn
                    ? "#2563EB"
                    : isOut
                      ? "#DC2626"
                      : "#8B72D8";

                  return (
                    <MapLibreGL.MarkerView
                      key={`${point.id}-${index}`}
                      id={`${point.id}-${index}`}
                      coordinate={[point.longitude, point.latitude]}
                    >
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => openLocationHistory(point.dateKey)}
                        className="items-center"
                      >
                        <View
                          style={{ borderColor: ringColor }}
                          className="w-10 h-10 rounded-full bg-white border-2 p-0.5 shadow-sm"
                        >
                          <Image
                            source={{ uri: profileUri }}
                            className="w-full h-full rounded-full"
                          />
                        </View>
                        <View
                          style={{ backgroundColor: ringColor }}
                          className="-mt-2 px-1.5 py-0.5 rounded-full border border-white"
                        >
                          <Text className="text-[9px] font-bold text-white">
                            {isIn ? "IN" : isOut ? "OUT" : "PT"}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    </MapLibreGL.MarkerView>
                  );
                })}
              </MapLibreGL.MapView>
            ) : (
              <View className="flex-1 items-center justify-center px-5">
                <MapPin size={24} color="#8B72D8" />

                <Text className="text-xs font-semibold text-slate-600 mt-1.5 text-center">
                  No route recorded for today yet
                </Text>
              </View>
            )}

            {routeCoords.length > 0 && (
              <TouchableOpacity
                onPress={fitTodayRoute}
                className="absolute bottom-2.5 right-2.5 flex-row items-center bg-white px-2.5 py-1.5 rounded-full border border-slate-200"
              >
                <Route size={13} color="#263B80" />

                <Text className="text-[11px] font-bold text-[#263B80] ml-1">
                  Fit Trail ({routeCoords.length})
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* TODAY SUMMARY */}

          <View className="flex-row justify-between bg-indigo-50 rounded-xl px-3 py-2 mb-3">
            <Text className="text-[11px] font-bold text-blue-700">
              IN:{" "}
              {formatTimeOnly(
                todayLocationRoute.checkIn?.timestamp
              )}
            </Text>

            <Text className="text-[11px] font-bold text-red-600">
              OUT:{" "}
              {formatTimeOnly(
                todayLocationRoute.checkOut?.timestamp
              )}
            </Text>

            <Text className="text-[11px] font-bold text-[#8B72D8]">
              Pts: {routeCoords.length}
            </Text>
          </View>

          {/* ONLY TODAY CHECK-IN / CHECK-OUT */}

          {recentLocations.length > 0 ? (
            <FlatList
              data={recentLocations}
              renderItem={renderLocationItem}
              keyExtractor={(item) => item.id}
              scrollEnabled={false}
            />
          ) : (
            <Text className="text-xs text-slate-500 text-center py-3">
              No check-in or check-out location recorded today.
            </Text>
          )}
        </View>

        {/* RECENT ATTENDANCE */}

        <View className="bg-white rounded-2xl p-4 mb-4 border border-slate-200 shadow-sm">
          {renderSectionHeader(
            "Recent Attendance",
            <Clock size={16} color="#2563EB" />,
            isAdmin && targetEmployeeId
              ? () =>
                  (navigation as any).navigate(
                    "EmployeeAttendanceHistory",
                    {
                      employeeId: targetEmployeeId,
                      employeeName: employeeData?.name || "",
                    }
                  )
              : undefined
          )}

          {renderSectionError("attendance")}

          {attendanceData.length > 0 ? (
            <FlatList
              data={attendanceData.slice(0, 3)}
              renderItem={renderAttendanceItem}
              keyExtractor={(item, index) =>
                item?._id ||
                item?.id ||
                `att-${index}-${item?.date || ""}`
              }
              scrollEnabled={false}
            />
          ) : (
            <Text className="text-xs text-slate-500 text-center py-3">
              No attendance records found
            </Text>
          )}
        </View>

        {/* RECENT LEAVES */}

        <View className="mb-4">
          {renderSectionHeader(
            "Recent Leaves",
            <CalendarDays size={16} color="#8B72D8" />,
            isAdmin && targetEmployeeId
              ? () =>
                  (navigation as any).navigate(
                    "EmployeeLeaveScreen",
                    {
                      employeeId: targetEmployeeId,
                    }
                  )
              : undefined
          )}

          {renderSectionError("leaves")}

          {recentLeaves.length > 0 ? (
            <FlatList
              data={recentLeaves.slice(0, 3)}
              renderItem={({ item }) =>
                renderLeaveItem(item)
              }
              keyExtractor={(item, index) =>
                item?._id || item?.id || `leave-${index}`
              }
              scrollEnabled={false}
            />
          ) : (
            <Text className="text-xs text-slate-500 text-center py-3">
              No recent leaves
            </Text>
          )}
        </View>

        {/* REIMBURSEMENTS */}

        <View className="mb-4">
          {renderSectionHeader(
            "Reimbursements",
            <Receipt size={16} color="#8B72D8" />,
            () =>
              (navigation as any).navigate(
                "EmployeeReimbursementScreen",
                {
                  employeeId: targetEmployeeId,
                }
              )
          )}

          {renderSectionError("reimbursements")}

          {recentReimbursements.length > 0 ? (
            <FlatList
              data={recentReimbursements}
              renderItem={({ item }) =>
                renderReimbursementItem(item)
              }
              keyExtractor={(item, index) =>
                item?._id || item?.id || `reimb-${index}`
              }
              scrollEnabled={false}
            />
          ) : (
            <Text className="text-xs text-slate-500 text-center py-3">
              No recent reimbursements
            </Text>
          )}
        </View>

        {/* RECENT TASKS */}

        <View className="mb-4">
          {renderSectionHeader(
            "Recent Tasks",
            <CheckSquare size={16} color="#263B80" />,
            isAdmin || !employeeId
              ? () =>
                  (navigation as any).navigate(
                    "EmployeeTaskScreen",
                    {
                      employeeId: targetEmployeeId,
                    }
                  )
              : undefined
          )}

          {renderSectionError("tasks")}

          {recentTasks.length > 0 ? (
            <FlatList
              data={recentTasks}
              renderItem={({ item }) =>
                renderTaskItem(item)
              }
              keyExtractor={(item, index) =>
                item?._id || item?.id || `task-${index}`
              }
              scrollEnabled={false}
            />
          ) : (
            <Text className="text-xs text-slate-500 text-center py-3">
              No recent tasks
            </Text>
          )}
        </View>
      </ScrollView>

      {/* BOTTOM EDIT BAR */}

      {isEditing && isAdmin && (
        <SafeAreaView
          edges={["bottom"]}
          className="bg-white border-t border-gray-100 px-4 py-3 flex-row"
        >
          <TouchableOpacity
            onPress={handleCancel}
            disabled={saving}
            className="flex-1 bg-slate-100 rounded-xl py-3.5 mr-3 flex-row items-center justify-center border border-slate-200"
          >
            <X size={19} color="#475569" />

            <Text className="ml-2 text-slate-700 font-semibold text-sm">
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleSave}
            disabled={saving}
            className={`flex-1 rounded-xl py-3.5 flex-row items-center justify-center ${
              saving ? "bg-blue-300" : "bg-[#8B72D8]"
            }`}
          >
            {saving ? (
              <ActivityIndicator
                size="small"
                color="#FFFFFF"
              />
            ) : (
              <Save size={19} color="#FFFFFF" />
            )}

            <Text className="ml-2 text-white font-semibold text-sm">
              {saving ? "Saving..." : "Save Changes"}
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      )}
    </SafeAreaView>
  );
};

export default EmployeeDetailsScreen;