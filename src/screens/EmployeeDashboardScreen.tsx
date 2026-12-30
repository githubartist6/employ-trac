import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  RefreshControl,
  StyleSheet,
  StatusBar,
  TextInput,
} from "react-native";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import {
  FileText,
  Wallet,
  Clock,
  CheckCircle,
  XCircle,
  Bell,
  BarChart3,
  Users,
  CalendarDays,
  Target,
  IndianRupee,
} from "lucide-react-native";
import AttendanceCheckIn from "../components/AttendanceCheckIn";

const API_BASE_URL = "https://employ-trac.onrender.com";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  lavender: "#EEF0FF",
  background: "#F4F6FC",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
  green: "#15803D",
  orange: "#EA8A25",
  red: "#DC5454",
};

type RangeKey = "week" | "month" | "quarter" | "custom";
type MetricKey = "attendance" | "leave" | "tasks" | "reimburse";

interface UserProfile {
  name: string;
  email: string;
  position?: string;
  phone?: string;
  address?: string;
  _id: string;
  avatar?: string;
  profilePicture?: string;
  department?: string;
  employeeId?: string;
}

interface AttendanceSummary {
  present: number;
  absent: number;
  leave: number;
  total: number;
}

interface Leave {
  id: string;
  type: string;
  dates: string;
  status: string;
}

interface Reimbursement {
  id: string;
  title: string;
  totalAmount: string;
  date: string;
  status: string;
}

interface AttendanceRecord {
  id: string;
  date: string;
  checkInTime: string;
  checkOutTime: string;
  totalHours: number;
  status: string;
}

interface TowerPoint {
  label: string;
  value: number;
}

interface BackendMetricsPayload {
  attendance: any[];
  leaves: any[];
  tasks: any[];
  reimbursements: any[];
}

const isValidISO = (val: string) => /^\d{4}-\d{2}-\d{2}$/.test(val.trim());

const toISO = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const extractArray = (json: any): any[] => {
  if (Array.isArray(json)) return json;
  if (Array.isArray(json?.data)) return json.data;
  if (Array.isArray(json?.records)) return json.records;
  if (Array.isArray(json?.leaves)) return json.leaves;
  if (Array.isArray(json?.tasks)) return json.tasks;
  if (Array.isArray(json?.attendance)) return json.attendance;
  if (Array.isArray(json?.reimbursements)) return json.reimbursements;
  return [];
};

const getRecordDate = (item: any): Date | null => {
  const raw =
    item?.date ||
    item?.startDate ||
    item?.createdAt ||
    item?.submittedAt ||
    item?.dueDate;
  if (!raw) return null;
  const d = new Date(raw);
  return Number.isNaN(d.getTime()) ? null : d;
};

const getRangeWindow = (
  rangeKey: RangeKey,
  customStart: string,
  customEnd: string
): { start: Date; end: Date } | null => {
  const now = new Date();
  const end = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    23,
    59,
    59
  );

  if (rangeKey === "week") {
    const start = new Date(end);
    start.setDate(end.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (rangeKey === "month") {
    const start = new Date(end);
    start.setDate(end.getDate() - 29);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (rangeKey === "quarter") {
    const start = new Date(end);
    start.setDate(end.getDate() - 89);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (
    !isValidISO(customStart) ||
    !isValidISO(customEnd) ||
    customStart > customEnd
  ) {
    return null;
  }
  const [sy, sm, sd] = customStart.split("-").map(Number);
  const [ey, em, ed] = customEnd.split("-").map(Number);
  return {
    start: new Date(sy, sm - 1, sd, 0, 0, 0),
    end: new Date(ey, em - 1, ed, 23, 59, 59),
  };
};

const computeHoursFromTimes = (checkIn?: string, checkOut?: string): number => {
  if (!checkIn || !checkOut) return 0;
  const inMs = Date.parse(`1970-01-01 ${checkIn}`);
  const outMs = Date.parse(`1970-01-01 ${checkOut}`);
  if (Number.isNaN(inMs) || Number.isNaN(outMs) || outMs <= inMs) return 0;
  return (outMs - inMs) / (1000 * 60 * 60);
};

const buildTowerSeries = (
  items: any[],
  metric: MetricKey,
  rangeKey: RangeKey,
  window: { start: Date; end: Date } | null
): TowerPoint[] => {
  if (!window) return [];

  const inRange = items.filter((item) => {
    const d = getRecordDate(item);
    return d ? d >= window.start && d <= window.end : false;
  });

  const metricValue = (dayItems: any[]) => {
    if (metric === "attendance") {
      return dayItems.reduce((s, r) => {
        const hrs =
          Number(r.totalHours) ||
          computeHoursFromTimes(r.checkInTime, r.checkOutTime) ||
          (r.checkInTime ? 1 : 0);
        return s + hrs;
      }, 0);
    }
    if (metric === "reimburse") {
      return dayItems.reduce(
        (s, r) => s + (Number(r.totalAmount ?? r.amount) || 0),
        0
      );
    }
    return dayItems.length;
  };

  if (rangeKey === "week") {
    const buckets: TowerPoint[] = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(window.start);
      day.setDate(window.start.getDate() + i);
      const dayISO = toISO(day);
      const dayItems = inRange.filter((it) => {
        const d = getRecordDate(it);
        return d && toISO(d) === dayISO;
      });
      buckets.push({
        label: day.toLocaleDateString("en-US", { weekday: "short" }),
        value: Number(metricValue(dayItems).toFixed(1)),
      });
    }
    return buckets;
  }

  const bucketCount = rangeKey === "month" ? 4 : rangeKey === "quarter" ? 3 : 4;
  const spanMs = Math.max(1, window.end.getTime() - window.start.getTime());
  const stepMs = spanMs / bucketCount;

  const buckets: TowerPoint[] = [];
  for (let i = 0; i < bucketCount; i++) {
    const bStart = window.start.getTime() + i * stepMs;
    const bEnd = i === bucketCount - 1 ? window.end.getTime() : bStart + stepMs;

    const bucketItems = inRange.filter((it) => {
      const d = getRecordDate(it);
      if (!d) return false;
      const t = d.getTime();
      return t >= bStart && t <= bEnd;
    });

    const label =
      rangeKey === "month"
        ? `W${i + 1}`
        : rangeKey === "quarter"
          ? `M${i + 1}`
          : `P${i + 1}`;

    buckets.push({
      label,
      value: Number(metricValue(bucketItems).toFixed(1)),
    });
  }
  return buckets;
};

/* Skeleton Components */
const SkeletonBlock = ({
  height,
  width = "100%",
  radius = 12,
  style,
}: {
  height: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: any;
}) => (
  <View
    style={[
      {
        height,
        width,
        borderRadius: radius,
        backgroundColor: "#E5E9F5",
      },
      style,
    ]}
  />
);

const DashboardSkeleton = ({ topInset }: { topInset: number }) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    style={{ flex: 1, backgroundColor: COLORS.background }}
  >
    <View
      style={{
        backgroundColor: COLORS.purple,
        paddingTop: topInset + 14,
      }}
      className="pb-6 px-4 rounded-b-3xl"
    >
      <SkeletonBlock
        height={26}
        width="50%"
        radius={8}
        style={{ backgroundColor: "rgba(255,255,255,0.28)" }}
      />
      <SkeletonBlock
        height={14}
        width="32%"
        radius={6}
        style={{ marginTop: 8, backgroundColor: "rgba(255,255,255,0.22)" }}
      />
      <View className="bg-white rounded-2xl p-4 flex-row items-center mt-5">
        <SkeletonBlock height={64} width={64} radius={32} />
        <View className="ml-4 flex-1">
          <SkeletonBlock height={18} width="65%" radius={6} />
          <SkeletonBlock height={13} width="45%" radius={6} style={{ marginTop: 8 }} />
          <SkeletonBlock height={12} width="38%" radius={6} style={{ marginTop: 6 }} />
        </View>
      </View>
    </View>

    <View className="px-4 mt-6">
      <SkeletonBlock height={54} radius={16} />
    </View>

    <View className="px-4 mt-6">
      <View className="bg-white rounded-2xl p-4">
        <SkeletonBlock height={18} width="45%" radius={6} />
        <View style={styles.towerStage} className="mt-5">
          {[55, 92, 68, 112, 80, 96, 62].map((h, idx) => (
            <View key={idx} style={styles.towerColumn}>
              <SkeletonBlock height={h} width="72%" radius={10} />
              <SkeletonBlock height={10} width={26} radius={5} style={{ marginTop: 8 }} />
            </View>
          ))}
        </View>
      </View>
    </View>

    <View className="px-4 mt-6 mb-8">
      <View className="bg-white rounded-2xl p-4">
        <SkeletonBlock height={16} width="35%" radius={6} />
        <SkeletonBlock height={48} radius={12} style={{ marginTop: 14 }} />
        <SkeletonBlock height={48} radius={12} style={{ marginTop: 10 }} />
      </View>
    </View>
  </ScrollView>
);

const TowerSkeleton = () => (
  <View className="pt-4">
    <View style={styles.towerStage}>
      {[48, 86, 64, 108, 74, 92, 58].map((h, idx) => (
        <View key={idx} style={styles.towerColumn}>
          <SkeletonBlock height={10} width={24} radius={4} style={{ marginBottom: 6 }} />
          <SkeletonBlock height={h} width="72%" radius={10} />
          <SkeletonBlock height={10} width={26} radius={5} style={{ marginTop: 8 }} />
        </View>
      ))}
    </View>
  </View>
);

const EmployeeDashboardScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [loading, setLoading] = useState(true);
  const [graphLoading, setGraphLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [attendanceSummary, setAttendanceSummary] =
    useState<AttendanceSummary | null>(null);
  const [recentLeaves, setRecentLeaves] = useState<Leave[]>([]);
  const [pendingReimbursements, setPendingReimbursements] = useState<
    Reimbursement[]
  >([]);
  const [recentAttendance, setRecentAttendance] = useState<AttendanceRecord[]>(
    []
  );
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  const [rangeKey, setRangeKey] = useState<RangeKey>("week");
  const [activeMetric, setActiveMetric] = useState<MetricKey>("attendance");
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 14);
    return toISO(d);
  });
  const [customEnd, setCustomEnd] = useState(() => toISO(new Date()));

  const [backendMetrics, setBackendMetrics] = useState<BackendMetricsPayload>({
    attendance: [],
    leaves: [],
    tasks: [],
    reimbursements: [],
  });

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const fetchMyMetrics = useCallback(async (token: string) => {
    setGraphLoading(true);
    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    const safeGet = async (url: string) => {
      try {
        const res = await fetch(url, { headers });
        if (!res.ok) return [];
        const json = await res.json();
        return extractArray(json);
      } catch {
        return [];
      }
    };

    const [attendance, leaves, myTasks, createdTasks, reimbursements] =
      await Promise.all([
        safeGet(`${API_BASE_URL}/attendance/my`),
        safeGet(`${API_BASE_URL}/leave/`),
        safeGet(`${API_BASE_URL}/tasks/my`),
        safeGet(`${API_BASE_URL}/tasks/created`),
        safeGet(`${API_BASE_URL}/reimburse/my`),
      ]);

    const taskMap = new Map<string, any>();
    [...myTasks, ...createdTasks].forEach((t, idx) => {
      const key = String(t?._id || t?.id || `task-${idx}`);
      taskMap.set(key, t);
    });

    setBackendMetrics({
      attendance,
      leaves,
      tasks: Array.from(taskMap.values()),
      reimbursements,
    });
    setGraphLoading(false);
  }, []);

  const fetchDashboardData = useCallback(
    async (isRefreshing = false) => {
      try {
        if (isRefreshing) setRefreshing(true);

        const token = await AsyncStorage.getItem("token");
        if (!token) {
          Alert.alert(
            "Error",
            "No authentication token found. Please login again."
          );
          (navigation as any).navigate("EmployeeLogin");
          return;
        }

        const response = await fetch(`${API_BASE_URL}/employee/dashboard`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error("Failed to fetch dashboard data");
        }

        const data = await response.json();
        if (data.success) {
          setUserProfile(data.data.profile || null);
          setAttendanceSummary(data.data.attendanceSummary);
          setRecentLeaves(data.data.recentLeaves || []);
          setPendingReimbursements(data.data.pendingReimbursements || []);
          setRecentAttendance(data.data.recentAttendance || []);

          await fetchMyMetrics(token);
        } else {
          throw new Error(data.message || "Failed to load dashboard data");
        }
      } catch (error) {
        console.error("Error fetching dashboard data:", error);
        Alert.alert(
          "Error",
          (error as Error).message || "Failed to load dashboard data"
        );
      } finally {
        if (isRefreshing) setRefreshing(false);
        else setLoading(false);
      }
    },
    [navigation, fetchMyMetrics]
  );

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useFocusEffect(
    React.useCallback(() => {
      fetchUnreadNotifications();
    }, [])
  );

  const fetchUnreadNotifications = async () => {
    try {
      const token = await AsyncStorage.getItem("token");
      const userId = await AsyncStorage.getItem("userId");
      if (!token || !userId) return;

      const response = await fetch(
        `${API_BASE_URL}/notifications/user/${userId}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) return;
      const data = await response.json();
      const unreadCount = (data.notifications || []).filter(
        (n: any) => !n.isRead
      ).length;
      setUnreadNotifications(unreadCount);
    } catch (error) {
      console.error("Error fetching unread notifications:", error);
    }
  };

  const onRefresh = () => {
    Haptics.selectionAsync();
    fetchDashboardData(true);
    fetchUnreadNotifications();
  };

  const rangeWindow = useMemo(
    () => getRangeWindow(rangeKey, customStart, customEnd),
    [rangeKey, customStart, customEnd]
  );

  const towerData = useMemo<TowerPoint[]>(() => {
    const source =
      activeMetric === "attendance"
        ? backendMetrics.attendance
        : activeMetric === "leave"
          ? backendMetrics.leaves
          : activeMetric === "tasks"
            ? backendMetrics.tasks
            : backendMetrics.reimbursements;

    return buildTowerSeries(source, activeMetric, rangeKey, rangeWindow);
  }, [backendMetrics, activeMetric, rangeKey, rangeWindow]);

  const maxTowerValue = useMemo(
    () => Math.max(1, ...towerData.map((d) => d.value)),
    [towerData]
  );

  const metricSummary = useMemo(() => {
    const total = towerData.reduce((sum, pt) => sum + pt.value, 0);
    if (activeMetric === "reimburse") {
      return {
        title: "My Reimbursements",
        headline: `₹${Math.round(total).toLocaleString("en-IN")}`,
        color: COLORS.green,
      };
    }
    if (activeMetric === "leave") {
      return {
        title: "My Leaves",
        headline: `${total}`,
        color: COLORS.orange,
      };
    }
    if (activeMetric === "tasks") {
      return {
        title: "My Tasks",
        headline: `${total}`,
        color: COLORS.navy,
      };
    }
    return {
      title: "My Attendance Hours",
      headline: `${total.toFixed(1)}h`,
      color: COLORS.purple,
    };
  }, [activeMetric, towerData]);

  if (loading) {
    return <DashboardSkeleton topInset={insets.top} />;
  }

  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      style={{ backgroundColor: COLORS.background }}
      className="flex-1"
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={COLORS.purple}
        />
      }
    >
      <StatusBar barStyle="light-content" backgroundColor={COLORS.purple} />

      {/* Header */}
      <View
        style={{
          backgroundColor: COLORS.purple,
          paddingTop: insets.top + 14,
        }}
        className="pb-6 px-4 rounded-b-3xl"
      >
        <View className="flex-row justify-between items-center mb-5">
          <View>
            <Text className="text-white text-2xl font-bold">
              {getGreeting()}!
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.85)" }}>
              {userProfile?.name}
            </Text>
          </View>
          <TouchableOpacity
            style={{ backgroundColor: "rgba(255,255,255,0.18)" }}
            className="p-2.5 rounded-xl relative"
            onPress={() => {
              Haptics.selectionAsync();
              (navigation as any).navigate("NotificationScreen");
            }}
          >
            <Bell size={22} color="white" />
            {unreadNotifications > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadNotifications > 99 ? "99+" : unreadNotifications}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Profile Card */}
        <View className="bg-white rounded-2xl p-4 flex-row items-center shadow-md">
          <Image
            source={{
              uri: userProfile?.profilePicture
                ? `${API_BASE_URL}/${userProfile.profilePicture}`
                : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D",
            }}
            className="w-16 h-16 rounded-full"
          />
          <View className="ml-4 flex-1">
            <Text className="text-[#263247] font-bold text-lg">
              {userProfile?.name}
            </Text>
            <Text className="text-[#8791A5]">{userProfile?.position}</Text>
            <Text className="text-[#8791A5] text-sm">
              {userProfile?.department}
            </Text>
          </View>
        </View>
      </View>

      {/* Quick Actions */}
      <View className="px-4 mt-6">
        <Text className="text-[#263247] font-bold text-lg mb-3">
          Quick Actions
        </Text>
        <View className="flex-row gap-4">
          <AttendanceCheckIn employeeId={userProfile?._id} />
        </View>
      </View>

      {/* Linear Tower Graph Section (Employee Own Routes Only, No Export) */}
      <View className="px-4 mt-6">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center">
            <BarChart3 size={20} color={COLORS.purple} />
            <Text className="text-[#263247] font-bold text-lg ml-2">
              My Tower Graph
            </Text>
          </View>
          <View
            className="px-3 py-1 rounded-full"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Text className="text-xs font-bold" style={{ color: COLORS.navy }}>
              {rangeKey.toUpperCase()}
            </Text>
          </View>
        </View>

        <View
          className="bg-white rounded-2xl p-4"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          {/* Range Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-3"
          >
            {(
              [
                { key: "week", label: "Week" },
                { key: "month", label: "Month" },
                { key: "quarter", label: "Quarter" },
                { key: "custom", label: "Custom" },
              ] as const
            ).map((r) => {
              const active = rangeKey === r.key;
              return (
                <TouchableOpacity
                  key={r.key}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setRangeKey(r.key);
                  }}
                  className="mr-2 px-3.5 py-1.5 rounded-full"
                  style={{
                    backgroundColor: active ? COLORS.purple : COLORS.lavender,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: active ? "#FFFFFF" : COLORS.navy }}
                  >
                    {r.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Custom Date Inputs */}
          {rangeKey === "custom" && (
            <View className="flex-row mb-3">
              <View className="flex-1 mr-2">
                <Text className="text-[11px] mb-1 text-[#8791A5]">
                  Start (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={customStart}
                  onChangeText={setCustomStart}
                  maxLength={10}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A0A7B5"
                  className="rounded-xl px-3 py-2 text-xs"
                  style={{ backgroundColor: "#F5F6FA", color: COLORS.text }}
                />
              </View>
              <View className="flex-1 ml-2">
                <Text className="text-[11px] mb-1 text-[#8791A5]">
                  End (YYYY-MM-DD)
                </Text>
                <TextInput
                  value={customEnd}
                  onChangeText={setCustomEnd}
                  maxLength={10}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A0A7B5"
                  className="rounded-xl px-3 py-2 text-xs"
                  style={{ backgroundColor: "#F5F6FA", color: COLORS.text }}
                />
              </View>
            </View>
          )}

          {!rangeWindow && (
            <Text className="text-xs mb-3" style={{ color: COLORS.red }}>
              Enter valid custom dates (YYYY-MM-DD, start ≤ end).
            </Text>
          )}

          {/* Metric Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-4"
          >
            {(
              [
                { key: "attendance", label: "Attendance", icon: Users },
                { key: "leave", label: "Leave", icon: CalendarDays },
                { key: "tasks", label: "Tasks", icon: Target },
                { key: "reimburse", label: "Reimburse", icon: IndianRupee },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeMetric === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setActiveMetric(tab.key);
                  }}
                  className="flex-row items-center mr-2 px-3 py-2 rounded-xl"
                  style={{
                    backgroundColor: active ? COLORS.navy : "#F5F6FA",
                  }}
                >
                  <Icon size={14} color={active ? "#FFFFFF" : COLORS.muted} />
                  <Text
                    className="text-xs font-semibold ml-1.5"
                    style={{ color: active ? "#FFFFFF" : COLORS.text }}
                  >
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Summary Row */}
          <View className="flex-row items-baseline justify-between mb-3">
            <Text className="text-sm font-bold" style={{ color: COLORS.text }}>
              {metricSummary.title}
            </Text>
            <Text
              className="text-xl font-bold"
              style={{ color: metricSummary.color }}
            >
              {metricSummary.headline}
            </Text>
          </View>

          {/* Linear Tower Graph */}
          {graphLoading ? (
            <TowerSkeleton />
          ) : towerData.length === 0 ? (
            <View className="h-44 items-center justify-center">
              <Text className="text-xs text-[#8791A5]">
                No records found for this date range.
              </Text>
            </View>
          ) : (
            <View className="pt-4">
              <View style={styles.towerStage}>
                <View style={styles.gridLineTop} />
                <View style={styles.gridLineMid} />

                {towerData.map((pt) => {
                  const ratio = pt.value / maxTowerValue;
                  const heightPx =
                    pt.value <= 0 ? 6 : Math.max(14, Math.round(ratio * 118));

                  return (
                    <View key={pt.label} style={styles.towerColumn}>
                      <Text
                        className="text-[10px] font-bold mb-1.5"
                        style={{ color: COLORS.navy }}
                        numberOfLines={1}
                      >
                        {activeMetric === "reimburse"
                          ? `₹${Math.round(pt.value)}`
                          : pt.value}
                      </Text>

                      <View
                        style={[
                          styles.towerTrack,
                          { backgroundColor: COLORS.lavender },
                        ]}
                      >
                        <View
                          style={[
                            styles.towerBar,
                            {
                              height: heightPx,
                              backgroundColor: metricSummary.color,
                            },
                          ]}
                        />
                      </View>

                      <Text
                        className="text-[11px] font-semibold mt-2"
                        style={{ color: COLORS.muted }}
                      >
                        {pt.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}
        </View>
      </View>

      {/* Stats Overview */}
      <View className="px-4 mt-6">
        <Text className="text-[#263247] font-bold text-lg mb-3">
          Attendance Summary
        </Text>
        <View
          className="bg-white rounded-2xl p-4"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          <View className="flex-row justify-around mb-4">
            <View className="items-center">
              <Text
                className="text-2xl font-bold"
                style={{ color: COLORS.purple }}
              >
                {attendanceSummary?.present || 0}
              </Text>
              <Text className="text-[#8791A5] text-sm">Present</Text>
            </View>
            <View className="w-0.5 bg-gray-300 opacity-40" />
            <View className="items-center">
              <Text
                className="text-2xl font-bold"
                style={{ color: COLORS.orange }}
              >
                {attendanceSummary?.leave || 0}
              </Text>
              <Text className="text-[#8791A5] text-sm">On Leave</Text>
            </View>
            <View className="w-0.5 bg-gray-300 opacity-40" />
            <View className="items-center">
              <Text className="text-2xl font-bold text-[#263247]">
                {attendanceSummary?.total || 0}
              </Text>
              <Text className="text-[#8791A5] text-sm">Total</Text>
            </View>
          </View>

          <View className="h-2 bg-[#EEF0FF] rounded-full overflow-hidden">
            <View
              className="h-full rounded-full"
              style={{
                backgroundColor: COLORS.purple,
                width: `${attendanceSummary?.total ? (attendanceSummary.present / attendanceSummary.total) * 100 : 0}%`,
              }}
            />
          </View>
        </View>
      </View>

      {/* Recent Leaves */}
      <View className="px-4 mt-6">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-[#263247] font-bold text-lg">
            Recent Leaves
          </Text>
          <TouchableOpacity
            onPress={() => (navigation as any).navigate("Leave")}
          >
            <Text className="font-semibold" style={{ color: COLORS.purple }}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        <View
          className="bg-white rounded-2xl overflow-hidden"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          {recentLeaves.map((leave) => (
            <TouchableOpacity
              key={leave.id}
              onPress={() =>
                (navigation as any).navigate("LeaveDetail", {
                  leaveId: leave.id,
                })
              }
              className="flex-row items-center p-4 border-b border-gray-100"
            >
              <View
                className="p-2.5 rounded-xl"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <FileText size={22} color={COLORS.purple} />
              </View>
              <View className="ml-3.5 flex-1">
                <Text className="font-semibold text-[#263247]">
                  {leave.type}
                </Text>
                <Text className="text-[#8791A5] text-sm">{leave.dates}</Text>
              </View>
              <View
                className={`px-3 py-1 rounded-full ${
                  leave.status === "Approved"
                    ? "bg-green-100"
                    : leave.status === "Pending"
                      ? "bg-yellow-100"
                      : "bg-red-100"
                }`}
              >
                {leave.status === "Approved" ? (
                  <View className="flex-row items-center">
                    <CheckCircle size={15} color="#15803D" />
                    <Text className="text-green-800 text-xs font-semibold ml-1">
                      Approved
                    </Text>
                  </View>
                ) : leave.status === "Pending" ? (
                  <View className="flex-row items-center">
                    <Clock size={15} color="#B45309" />
                    <Text className="text-yellow-800 text-xs font-semibold ml-1">
                      Pending
                    </Text>
                  </View>
                ) : (
                  <View className="flex-row items-center">
                    <XCircle size={15} color="#DC2626" />
                    <Text className="text-red-800 text-xs font-semibold ml-1">
                      Rejected
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Reimbursements */}
      <View className="px-4 mt-6">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-[#263247] font-bold text-lg">
            Recent Reimbursements
          </Text>
          <TouchableOpacity
            onPress={() => (navigation as any).navigate("Reimburse")}
          >
            <Text className="font-semibold" style={{ color: COLORS.purple }}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        <View
          className="bg-white rounded-2xl overflow-hidden"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          {pendingReimbursements.map((reimbursement) => (
            <TouchableOpacity
              key={reimbursement.id}
              onPress={() =>
                (navigation as any).navigate("ReimburseDetail", {
                  reimburseId: reimbursement.id,
                })
              }
              className="flex-row items-center p-4 border-b border-gray-100"
            >
              <View
                className="p-2.5 rounded-xl"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Wallet size={22} color={COLORS.purple} />
              </View>
              <View className="ml-3.5 flex-1">
                <Text className="font-semibold text-[#263247]">
                  {reimbursement.title}
                </Text>
                <Text className="text-[#8791A5] text-sm">
                  {reimbursement.date}
                </Text>
              </View>
              <View className="items-end">
                <Text className="font-bold text-[#263247]">
                  {reimbursement.totalAmount}
                </Text>
                <View
                  className={`px-2 py-0.5 rounded-full mt-1 ${
                    reimbursement.status === "Approved"
                      ? "bg-green-100"
                      : "bg-yellow-100"
                  }`}
                >
                  <Text
                    className={`text-xs ${
                      reimbursement.status === "Approved"
                        ? "text-green-800"
                        : "text-yellow-800"
                    }`}
                  >
                    {reimbursement.status}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Recent Attendance */}
      <View className="px-4 mt-6 mb-8">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-[#263247] font-bold text-lg">
            Recent Attendance
          </Text>
          <TouchableOpacity
            onPress={() =>
              (navigation as any).navigate("EmployeeAttendanceScreen", {
                employeeId: userProfile?._id,
              })
            }
          >
            <Text className="font-semibold" style={{ color: COLORS.purple }}>
              View All
            </Text>
          </TouchableOpacity>
        </View>

        <View
          className="bg-white rounded-2xl overflow-hidden"
          style={{ borderWidth: 1, borderColor: COLORS.border }}
        >
          {recentAttendance.map((attendance) => (
            <TouchableOpacity
              key={attendance.id}
              onPress={() =>
                (navigation as any).navigate("EmployeeAttendanceScreen", {
                  employeeId: userProfile?._id,
                  focusDate: attendance.date,
                })
              }
              className="flex-row items-center p-4 border-b border-gray-100"
            >
              <View
                className="p-2.5 rounded-xl"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Clock size={22} color={COLORS.purple} />
              </View>
              <View className="ml-3.5 flex-1">
                <Text className="font-semibold text-[#263247]">
                  {new Date(attendance.date).toDateString()}
                </Text>
                <Text className="text-green-600 text-sm font-semibold">
                  Check-in: {attendance.checkInTime}
                </Text>
                <Text className="text-red-500 text-sm font-semibold">
                  Check-out: {attendance.checkOutTime}
                </Text>
              </View>
              <View className="items-end">
                <Text className="font-bold text-[#263247]">
                  {(attendance.totalHours || 0).toFixed(2)}h
                </Text>
                <View
                  className={`px-2 py-0.5 rounded-full mt-1 ${
                    attendance.status === "present"
                      ? "bg-green-100"
                      : attendance.status === "late"
                        ? "bg-yellow-100"
                        : "bg-red-100"
                  }`}
                >
                  <Text
                    className={`text-xs capitalize ${
                      attendance.status === "present"
                        ? "text-green-800"
                        : attendance.status === "late"
                          ? "text-yellow-800"
                          : "text-red-800"
                    }`}
                  >
                    {attendance.status}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  badge: {
    position: "absolute",
    right: 4,
    top: 2,
    backgroundColor: "#DC2626",
    borderRadius: 10,
    minWidth: 14,
    height: 14,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "white",
    fontSize: 9,
    fontWeight: "bold",
  },
  towerStage: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingBottom: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
    position: "relative",
  },
  gridLineTop: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 28,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#E5E9F5",
  },
  gridLineMid: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 84,
    borderTopWidth: 1,
    borderStyle: "dashed",
    borderColor: "#EEF1FA",
  },
  towerColumn: {
    flex: 1,
    alignItems: "center",
    marginHorizontal: 2,
  },
  towerTrack: {
    width: "72%",
    maxWidth: 34,
    height: 122,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  towerBar: {
    width: "100%",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
});

export default EmployeeDashboardScreen;