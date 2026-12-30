import React, { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Image,
  Share,
  Modal,
  SafeAreaView,
  StatusBar,
  Platform,
  Animated,
} from "react-native";
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  Clock,
  Download,
  Calendar,
  FileText,
} from "lucide-react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Picker } from "@react-native-picker/picker";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import LeaveBalance from "../components/LeaveBalance";

const API_URL = "https://employ-trac.onrender.com";

interface LeaveRequest {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason?: string;
  status: "pending" | "approved" | "rejected" | string;
  createdAt: string;
  updatedAt: string;
  days?: number;
}

type StatusFilter = "all" | "pending" | "approved" | "rejected";
type PeriodMode = "all" | "month";

const SkeletonBox = ({ className = "" }: { className?: string }) => {
  const pulse = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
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
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  return (
    <Animated.View
      style={{ opacity: pulse }}
      className={`bg-gray-200 rounded-xl ${className}`}
    />
  );
};

const LeaveScreenSkeleton = () => (
  <SafeAreaView className="flex-1 bg-[#F5F7FB]">
    <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />
    <View className="bg-[#7B61FF] pt-12 pb-6 px-4 rounded-b-3xl">
      <View className="flex-row justify-between items-center mb-6">
        <SkeletonBox className="w-16 h-6 bg-white/30" />
        <SkeletonBox className="w-36 h-6 bg-white/30" />
        <SkeletonBox className="w-7 h-7 bg-white/30 rounded-full" />
      </View>
      <View className="bg-white rounded-2xl p-4 flex-row items-center">
        <SkeletonBox className="w-16 h-16 rounded-full" />
        <View className="ml-4 flex-1 gap-2">
          <SkeletonBox className="w-36 h-4" />
          <SkeletonBox className="w-24 h-3" />
          <SkeletonBox className="w-28 h-3" />
        </View>
      </View>
    </View>

    <View className="px-4 mt-5 gap-3">
      <SkeletonBox className="w-32 h-4" />
      <SkeletonBox className="w-full h-24 rounded-2xl" />

      <SkeletonBox className="w-24 h-4 mt-2" />
      <SkeletonBox className="w-full h-36 rounded-2xl" />

      <SkeletonBox className="w-36 h-4 mt-2" />
      {[1, 2, 3].map((k) => (
        <View
          key={k}
          className="bg-white rounded-2xl p-4 border border-gray-100 gap-3"
        >
          <View className="flex-row justify-between items-center">
            <View className="flex-row items-center gap-3 flex-1">
              <SkeletonBox className="w-11 h-11 rounded-xl" />
              <View className="gap-2 flex-1">
                <SkeletonBox className="w-32 h-4" />
                <SkeletonBox className="w-40 h-3" />
              </View>
            </View>
            <SkeletonBox className="w-20 h-6 rounded-full" />
          </View>
          <View className="flex-row gap-3 items-center">
            <SkeletonBox className="w-16 h-16 rounded-xl" />
            <View className="flex-1 gap-2">
              <SkeletonBox className="w-20 h-3" />
              <SkeletonBox className="w-full h-4" />
            </View>
          </View>
        </View>
      ))}
    </View>
  </SafeAreaView>
);

const EmployeeLeaveScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserRole, setCurrentUserRole] = useState<string>("employee");
  const [resolvedEmployeeId, setResolvedEmployeeId] = useState<string | null>(
    (route.params as any)?.employeeId || null
  );
  const [employeeName, setEmployeeName] = useState("");
  const [userProfile, setUserProfile] = useState<any>(null);
  const [joiningDate, setJoiningDate] = useState<Date | null>(null);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [periodMode, setPeriodMode] = useState<PeriodMode>("all");
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tempSelectedDate, setTempSelectedDate] = useState(new Date());

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const paramEmployeeId: string | undefined = (route.params as any)?.employeeId;

  const normalizeRole = (role?: string | null) =>
    String(role || "")
      .toLowerCase()
      .replace(/[\s_-]/g, "");

  const isAdminUser =
    normalizeRole(currentUserRole) === "admin" ||
    normalizeRole(currentUserRole) === "superadmin";

  const normalizeDate = useCallback((value: string | Date): Date => {
    if (value instanceof Date) {
      return new Date(value.getFullYear(), value.getMonth(), value.getDate());
    }
    if (!value) return new Date();

    const datePart = String(value).split("T")[0];
    const parts = datePart.split("-").map(Number);
    if (parts.length === 3 && parts.every(Number.isFinite)) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }

    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return new Date();
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  }, []);

  const calcDaysFallback = useCallback(
    (leave: LeaveRequest): number => {
      if (typeof leave.days === "number" && leave.days > 0) return leave.days;
      const start = normalizeDate(leave.startDate).getTime();
      const end = normalizeDate(leave.endDate).getTime();
      const diff = Math.round((end - start) / (1000 * 60 * 60 * 24)) + 1;
      return Math.max(1, diff);
    },
    [normalizeDate]
  );

  const resolveAvatarUri = (pic?: string) => {
    if (!pic) {
      return "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60";
    }
    if (pic.startsWith("http://") || pic.startsWith("https://")) return pic;
    return `${API_URL}/${pic.replace(/^\/+/, "")}`;
  };

  const today = useMemo(() => normalizeDate(new Date()), [normalizeDate]);
  const minAllowedDate = useMemo(
    () => (joiningDate ? normalizeDate(joiningDate) : new Date(2026, 0, 1)),
    [joiningDate, normalizeDate]
  );
  const maxAllowedDate = today;

  const getDateInRange = useCallback(
    (date: Date) => {
      const d = normalizeDate(date);
      if (d < minAllowedDate) return minAllowedDate;
      if (d > maxAllowedDate) return maxAllowedDate;
      return d;
    },
    [minAllowedDate, maxAllowedDate, normalizeDate]
  );

  const formatDate = (date: Date) =>
    date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

  const extractList = (payload: any): LeaveRequest[] => {
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.leaves)) return payload.leaves;
    if (Array.isArray(payload?.data?.leaves)) return payload.data.leaves;
    return [];
  };

  const getAuthToken = useCallback(async () => {
    const token = await AsyncStorage.getItem("token");
    if (!token) {
      setErrorMsg("Session expired. Please login again.");
      return null;
    }
    return token;
  }, []);

  const fetchEmployeeLeaves = useCallback(
    async (
      targetId: string | null,
      authUserId: string | null,
      role: string,
      token: string
    ) => {
      const normRole = normalizeRole(role);
      const canTryAdminById =
        Boolean(targetId) &&
        (normRole === "admin" ||
          normRole === "superadmin" ||
          !normRole ||
          (authUserId && String(targetId) !== String(authUserId)));

      let response: Response;

      if (canTryAdminById && targetId) {
        response = await fetch(`${API_URL}/leave/all/${targetId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.status === 403) {
          response = await fetch(`${API_URL}/leave`, {
            headers: { Authorization: `Bearer ${token}` },
          });
        }
      } else {
        response = await fetch(`${API_URL}/leave`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      if (response.status === 401) {
        throw new Error("Unauthorized (401). Please login again.");
      }
      if (!response.ok) {
        throw new Error(`Leaves fetch failed (${response.status})`);
      }

      const data = await response.json();
      setLeaveRequests(extractList(data));
    },
    []
  );

  const fetchEmployeeData = useCallback(
    async (targetId: string | null, token: string) => {
      if (!targetId) return;

      const response = await fetch(`${API_URL}/employee/${targetId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (response.status === 401) {
        throw new Error("Unauthorized (401). Please login again.");
      }
      if (!response.ok) return;

      const data = await response.json();
      const employee = data?.data || data?.employee || data;
      if (!employee) return;

      setEmployeeName(employee.name || "");
      setUserProfile(employee);

      if (employee.role) {
        setCurrentUserRole(employee.role);
        await AsyncStorage.setItem("role", String(employee.role));
      }

      const joiningValue =
        employee.dateOfJoining || employee.joiningDate || employee.createdAt;
      setJoiningDate(
        joiningValue ? normalizeDate(joiningValue) : new Date(2026, 0, 1)
      );
    },
    [normalizeDate]
  );

  const loadData = useCallback(
    async (isPull = false) => {
      try {
        setErrorMsg(null);
        if (isPull) setRefreshing(true);
        else setLoading(true);

        const token = await getAuthToken();
        if (!token) return;

        const [storedUserId, storedRole] = await Promise.all([
          AsyncStorage.getItem("userId"),
          AsyncStorage.getItem("role"),
        ]);

        const effectiveRole = storedRole || "employee";
        setCurrentUserId(storedUserId);
        setCurrentUserRole(effectiveRole);

        const targetId = paramEmployeeId || storedUserId || null;
        setResolvedEmployeeId(targetId);

        await Promise.all([
          fetchEmployeeData(targetId, token),
          fetchEmployeeLeaves(targetId, storedUserId, effectiveRole, token),
        ]);
      } catch (error: any) {
        setErrorMsg(error?.message || "Failed to load leave data.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [getAuthToken, paramEmployeeId, fetchEmployeeData, fetchEmployeeLeaves]
  );

  useEffect(() => {
    loadData(false);
  }, [loadData, paramEmployeeId]);

  useEffect(() => {
    if (!joiningDate) return;
    const minYear = normalizeDate(joiningDate).getFullYear();

    if (selectedDate) {
      const norm = normalizeDate(selectedDate);
      if (norm < normalizeDate(joiningDate) || norm > today) {
        setSelectedDate(null);
      }
    }
    if (selectedYear < minYear) {
      setSelectedYear(minYear);
    }
  }, [joiningDate, normalizeDate, selectedDate, selectedYear, today]);

  const statusCounts = useMemo(() => {
    const counts = { all: leaveRequests.length, pending: 0, approved: 0, rejected: 0 };
    for (const l of leaveRequests) {
      const s = String(l.status || "pending").toLowerCase();
      if (s === "pending") counts.pending += 1;
      else if (s === "approved") counts.approved += 1;
      else if (s === "rejected") counts.rejected += 1;
    }
    return counts;
  }, [leaveRequests]);

  const filteredRequests = useMemo(() => {
    let filtered = [...leaveRequests];

    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (l) => String(l.status || "").toLowerCase() === statusFilter
      );
    }

    if (selectedDate) {
      const selected = normalizeDate(selectedDate);
      filtered = filtered.filter((leave) => {
        const start = normalizeDate(leave.startDate);
        const end = normalizeDate(leave.endDate);
        return selected >= start && selected <= end;
      });
    } else if (periodMode === "month") {
      const monthStart = new Date(selectedYear, selectedMonth - 1, 1);
      const monthEnd = new Date(selectedYear, selectedMonth, 0);
      filtered = filtered.filter((leave) => {
        const start = normalizeDate(leave.startDate);
        const end = normalizeDate(leave.endDate);
        return start <= monthEnd && end >= monthStart;
      });
    }

    return filtered;
  }, [
    leaveRequests,
    statusFilter,
    selectedDate,
    periodMode,
    selectedMonth,
    selectedYear,
    normalizeDate,
  ]);

  const handleLeaveDecision = async (
    leaveId: string,
    decision: "approved" | "rejected"
  ) => {
    try {
      setActionLoadingId(leaveId);
      const token = await getAuthToken();
      if (!token) return;

      const endpoint =
        decision === "approved"
          ? `${API_URL}/leave/${leaveId}/approve`
          : `${API_URL}/leave/${leaveId}/reject`;

      const response = await fetch(endpoint, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok || data?.success === false) {
        throw new Error(data?.message || `Failed to ${decision} leave`);
      }

      setLeaveRequests((prev) =>
        prev.map((item) =>
          item._id === leaveId ? { ...item, status: decision } : item
        )
      );
      Alert.alert("Updated", `Leave marked as ${decision}.`);
    } catch (error: any) {
      Alert.alert("Error", error?.message || "Could not update leave status.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const openDatePicker = () => {
    setTempSelectedDate(getDateInRange(selectedDate || today));
    setShowDatePicker(true);
  };

  const applySelectedDate = () => {
    const normalized = normalizeDate(tempSelectedDate);
    if (normalized < minAllowedDate || normalized > maxAllowedDate) {
      Alert.alert(
        "Invalid Date",
        `Select a date between ${formatDate(minAllowedDate)} and ${formatDate(maxAllowedDate)}.`
      );
      return;
    }
    setSelectedDate(normalized);
    setPeriodMode("month");
    setSelectedMonth(normalized.getMonth() + 1);
    setSelectedYear(normalized.getFullYear());
    setShowDatePicker(false);
  };

  const onAndroidDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (event.type === "set" && date) {
      const normalized = normalizeDate(date);
      if (normalized >= minAllowedDate && normalized <= maxAllowedDate) {
        setSelectedDate(normalized);
        setPeriodMode("month");
        setSelectedMonth(normalized.getMonth() + 1);
        setSelectedYear(normalized.getFullYear());
      }
    }
  };

  const getStatusIcon = (status: string) => {
    switch (String(status).toLowerCase()) {
      case "approved":
        return <CheckCircle size={18} color="#10B981" />;
      case "rejected":
        return <XCircle size={18} color="#EF4444" />;
      default:
        return <Clock size={18} color="#F59E0B" />;
    }
  };

  const getStatusBadgeClasses = (status: string) => {
    switch (String(status).toLowerCase()) {
      case "approved":
        return { bg: "bg-emerald-500/15", text: "text-emerald-500" };
      case "rejected":
        return { bg: "bg-red-500/15", text: "text-red-500" };
      default:
        return { bg: "bg-amber-500/15", text: "text-amber-500" };
    }
  };

  const exportLeaves = () => {
    if (filteredRequests.length === 0) {
      Alert.alert("No Records", "There are no leave records to export.");
      return;
    }
    setShowExportModal(true);
  };

  const buildExportRows = useCallback(
    () =>
      filteredRequests.map((leave) => ({
        "Leave Type": leave.leaveType,
        "Start Date": normalizeDate(leave.startDate).toLocaleDateString("en-IN"),
        "End Date": normalizeDate(leave.endDate).toLocaleDateString("en-IN"),
        Days: calcDaysFallback(leave),
        Status: leave.status,
        Reason: leave.reason || "",
      })),
    [filteredRequests, normalizeDate, calcDaysFallback]
  );

  const shareDelimitedFile = async (
    rows: Record<string, string | number>[],
    delimiter: "," | "\t",
    extension: "csv" | "tsv"
  ) => {
    if (!rows.length) return;
    const headers = Object.keys(rows[0]).join(delimiter);
    const lines = rows.map((row) =>
      Object.values(row)
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(delimiter)
    );
    const content = [headers, ...lines].join("\n");

    const safeName = (employeeName || "employee").replace(/[^a-zA-Z0-9_-]/g, "_");
    const periodLabel =
      periodMode === "all" && !selectedDate
        ? "all_months"
        : `${selectedYear}_${selectedMonth}`;
    const fileUri = `${FileSystem.cacheDirectory}leaves_${safeName}_${periodLabel}.${extension}`;

    await FileSystem.writeAsStringAsync(fileUri, content, {
      encoding: FileSystem.EncodingType.UTF8,
    });

    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(fileUri, {
        mimeType: extension === "csv" ? "text/csv" : "text/tab-separated-values",
        dialogTitle: `Export Leave Records (${extension.toUpperCase()})`,
      });
    } else {
      await Share.share({ message: content, title: "Leave Records" });
    }
  };

  const exportToCSV = async () => {
    try {
      const rows = buildExportRows();
      if (!rows.length) return;
      await shareDelimitedFile(rows, ",", "csv");
      setShowExportModal(false);
    } catch {
      Alert.alert("Error", "Failed to export CSV");
    }
  };

  const exportToExcel = async () => {
    try {
      const rows = buildExportRows();
      if (!rows.length) return;
      await shareDelimitedFile(rows, "\t", "tsv");
      setShowExportModal(false);
    } catch {
      Alert.alert("Error", "Failed to export Excel");
    }
  };

  const exportToPDF = async () => {
    try {
      const rows = buildExportRows();
      if (!rows.length) return;

      let content = `Leave Records Report\nEmployee: ${employeeName || "Employee"}\n\n`;
      rows.forEach((r) => {
        content += `${r["Leave Type"]} | ${r["Start Date"]} - ${r["End Date"]} | ${r.Days}d | ${r.Status}\n`;
      });

      await Share.share({ message: content, title: "Leave Records - Summary" });
      setShowExportModal(false);
    } catch {
      Alert.alert("Error", "Failed to export report");
    }
  };

  const renderLeaveItem = ({ item }: { item: LeaveRequest }) => {
    const statusLower = String(item.status || "pending").toLowerCase();
    const isBusy = actionLoadingId === item._id;
    const badge = getStatusBadgeClasses(statusLower);

    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() =>
          (navigation as any).navigate("LeaveDetail", { leaveId: item._id })
        }
        className="bg-white rounded-xl p-3.5 mb-3 border border-gray-100"
      >
        <View className="flex-row justify-between items-center">
          <View className="flex-row items-center flex-1 mr-2">
            <View className="w-11 h-11 rounded-xl bg-slate-50 justify-center items-center">
              <FileText size={18} color="#6B7280" />
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-[15px] font-bold text-gray-900">
                {item.leaveType}
              </Text>
              <Text className="text-gray-500 mt-1 text-xs">
                {normalizeDate(item.startDate).toLocaleDateString("en-IN")} -{" "}
                {normalizeDate(item.endDate).toLocaleDateString("en-IN")}
              </Text>
            </View>
          </View>

          <View className="items-end">
            {getStatusIcon(statusLower)}
            <View className={`mt-1.5 px-2 py-1 rounded-full ${badge.bg}`}>
              <Text className={`font-bold text-xs ${badge.text}`}>
                {statusLower.charAt(0).toUpperCase() + statusLower.slice(1)}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center mt-3">
          <View className="rounded-xl bg-slate-50 justify-center items-center mr-3 px-4 py-3">
            <Text className="text-xl font-extrabold text-gray-900">
              {calcDaysFallback(item)}
            </Text>
            <Text className="text-gray-500 text-xs">Days</Text>
          </View>
          <View className="flex-1">
            {item.reason ? (
              <>
                <Text className="text-[13px] font-bold text-gray-900">
                  Reason
                </Text>
                <Text className="text-gray-500 mt-1.5 text-sm">
                  {item.reason}
                </Text>
              </>
            ) : (
              <Text className="text-gray-400 text-sm">No reason provided</Text>
            )}
          </View>
        </View>

        {isAdminUser && statusLower === "pending" && (
          <View className="flex-row gap-2.5 mt-3">
            <TouchableOpacity
              disabled={isBusy}
              onPress={() => handleLeaveDecision(item._id, "approved")}
              className="flex-1 py-2.5 rounded-xl items-center bg-emerald-500"
            >
              {isBusy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text className="text-white font-bold text-[13px]">Approve</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              disabled={isBusy}
              onPress={() => handleLeaveDecision(item._id, "rejected")}
              className="flex-1 py-2.5 rounded-xl items-center bg-red-500"
            >
              <Text className="text-white font-bold text-[13px]">Reject</Text>
            </TouchableOpacity>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const firstYear = joiningDate
    ? normalizeDate(joiningDate).getFullYear()
    : 2026;
  const currentYear = today.getFullYear();

  const availableYears = useMemo(
    () =>
      Array.from(
        { length: Math.max(1, currentYear - firstYear + 1) },
        (_, i) => firstYear + i
      ),
    [firstYear, currentYear]
  );

  const availableMonths = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => i + 1).filter((month) => {
        const monthStart = new Date(selectedYear, month - 1, 1);
        const monthEnd = new Date(selectedYear, month, 0);
        return monthEnd >= minAllowedDate && monthStart <= maxAllowedDate;
      }),
    [selectedYear, minAllowedDate, maxAllowedDate]
  );

  if (loading) {
    return <LeaveScreenSkeleton />;
  }

  const tabs: { key: StatusFilter; label: string; count: number }[] = [
    { key: "all", label: "All", count: statusCounts.all },
    { key: "pending", label: "Pending", count: statusCounts.pending },
    { key: "approved", label: "Approved", count: statusCounts.approved },
    { key: "rejected", label: "Rejected", count: statusCounts.rejected },
  ];

  return (
    <SafeAreaView className="flex-1 bg-[#F5F7FB]">
      <StatusBar barStyle="light-content" backgroundColor="#420fe8" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
          />
        }
      >
        <View className="bg-[#7B61FF] pt-12 pb-6 px-4 rounded-b-3xl">
          <View className="flex-row justify-between items-center mb-6">
            <TouchableOpacity
              className="flex-row items-center"
              onPress={() => navigation.goBack()}
            >
              <ArrowLeft size={26} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-1.5 text-base">
                Back
              </Text>
            </TouchableOpacity>

            <Text className="text-xl font-bold text-white">
              {employeeName ? `${employeeName}'s Leaves` : "Employee Leaves"}
            </Text>

            <TouchableOpacity onPress={exportLeaves}>
              <Download size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View className="bg-white rounded-2xl p-4 flex-row items-center shadow-md">
            <Image
              source={{ uri: resolveAvatarUri(userProfile?.profilePicture) }}
              className="w-16 h-16 rounded-full"
            />
            <View className="ml-4 flex-1">
              <Text className="text-[#212121] font-bold text-lg">
                {userProfile?.name || employeeName || "Employee"}
              </Text>
              <Text className="text-[#757575]">
                {userProfile?.position || ""}
              </Text>
              <Text className="text-[#757575] text-sm">
                {userProfile?.department || ""}
              </Text>
            </View>
          </View>
        </View>

        {errorMsg && (
          <View className="px-4 mt-4">
            <TouchableOpacity
              onPress={() => loadData(true)}
              className="bg-red-50 border border-red-200 rounded-xl p-3 flex-row justify-between items-center"
            >
              <Text className="text-red-600 text-xs font-semibold flex-1">
                {errorMsg}
              </Text>
              <Text className="text-[#6B4BDB] text-xs font-bold ml-2">
                Retry
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View className="px-4 mt-4">
          <Text className="text-base font-bold text-gray-900 mb-3">
            Leave Balance
          </Text>
          <LeaveBalance
            employeeId={
              resolvedEmployeeId && resolvedEmployeeId !== currentUserId
                ? resolvedEmployeeId
                : undefined
            }
            refresh={refreshing}
          />
        </View>

        <View className="px-4 mt-4">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-base font-bold text-gray-900">Filters</Text>
            <TouchableOpacity
              onPress={() => {
                setSelectedDate(null);
                setPeriodMode((prev) => (prev === "all" ? "month" : "all"));
              }}
              className={`px-3 py-1 rounded-full ${
                periodMode === "all" && !selectedDate
                  ? "bg-[#DDD6FE]"
                  : "bg-gray-200"
              }`}
            >
              <Text className="text-xs font-semibold text-[#5B3BBF]">
                {periodMode === "all" && !selectedDate
                  ? "All Months"
                  : "Show All Months"}
              </Text>
            </TouchableOpacity>
          </View>

          <View className="bg-white rounded-2xl p-3.5 shadow-sm">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-3"
            >
              {tabs.map((tab) => {
                const active = statusFilter === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => setStatusFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-full mr-2 flex-row items-center gap-1.5 ${
                      active ? "bg-[#6B4BDB]" : "bg-gray-100"
                    }`}
                  >
                    <Text
                      className={`text-xs font-semibold ${
                        active ? "text-white" : "text-gray-600"
                      }`}
                    >
                      {tab.label}
                    </Text>
                    <Text
                      className={`text-[11px] font-bold ${
                        active ? "text-white/90" : "text-gray-500"
                      }`}
                    >
                      {tab.count}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View className="flex-row gap-2.5">
              <View className="flex-1 min-w-0">
                <Text className="text-gray-500 text-xs font-semibold mb-2">
                  Month
                </Text>
                <View className="h-[54px] justify-center border border-gray-200 rounded-xl bg-white overflow-hidden">
                  <Picker
                    selectedValue={selectedMonth}
                    onValueChange={(value) => {
                      setSelectedMonth(Number(value));
                      setPeriodMode("month");
                      setSelectedDate(null);
                    }}
                    className="h-[54px] w-full text-gray-900"
                    dropdownIconColor="#6B4BDB"
                  >
                    {availableMonths.map((month) => (
                      <Picker.Item
                        key={month}
                        label={new Date(2026, month - 1).toLocaleString(
                          "en-IN",
                          { month: "long" }
                        )}
                        value={month}
                        color="#111827"
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              <View className="flex-1 min-w-0">
                <Text className="text-gray-500 text-xs font-semibold mb-2">
                  Year
                </Text>
                <View className="h-[54px] justify-center border border-gray-200 rounded-xl bg-white overflow-hidden">
                  <Picker
                    selectedValue={selectedYear}
                    onValueChange={(value) => {
                      const year = Number(value);
                      setSelectedYear(year);
                      setPeriodMode("month");
                      setSelectedDate(null);
                    }}
                    className="h-[54px] w-full text-gray-900"
                    dropdownIconColor="#6B4BDB"
                  >
                    {availableYears.map((year) => (
                      <Picker.Item
                        key={year}
                        label={year.toString()}
                        value={year}
                        color="#111827"
                      />
                    ))}
                  </Picker>
                </View>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={openDatePicker}
              className="mt-4 flex-row items-center rounded-2xl border border-[#DDD6FE] bg-[#F5F3FF] px-3 py-3"
            >
              <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#E9E3FF]">
                <Calendar size={21} color="#6B4BDB" />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-xs font-semibold text-[#8B7BB8]">
                  FILTER BY DATE
                </Text>
                <Text className="mt-1 text-sm font-bold text-[#5B3BBF]">
                  {selectedDate
                    ? formatDate(selectedDate)
                    : "Select a specific date"}
                </Text>
                <Text className="mt-1 text-xs text-gray-500">
                  {formatDate(minAllowedDate)} - {formatDate(maxAllowedDate)}
                </Text>
              </View>
              {selectedDate ? (
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setSelectedDate(null)}
                  className="rounded-full bg-red-50 p-2"
                >
                  <XCircle size={20} color="#EF4444" />
                </TouchableOpacity>
              ) : (
                <Calendar size={19} color="#8B7BB8" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        <View className="px-4 mt-4 mb-6">
          <View className="flex-row justify-between items-center mb-3">
            <Text className="text-base font-bold text-gray-900">
              Leave Requests
            </Text>
            <Text className="text-xs font-semibold text-gray-500">
              {filteredRequests.length} records
            </Text>
          </View>

          <View className="bg-white rounded-xl p-3 shadow-sm">
            {filteredRequests.length > 0 ? (
              <FlatList
                data={filteredRequests}
                renderItem={renderLeaveItem}
                keyExtractor={(item) => item._id}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View className="p-8 justify-center items-center gap-2.5">
                <Calendar size={32} color="#9CA3AF" />
                <Text className="text-gray-500 text-center">
                  No leave records found for selected filters
                </Text>
                {(statusFilter !== "all" ||
                  periodMode === "month" ||
                  selectedDate) && (
                  <TouchableOpacity
                    onPress={() => {
                      setStatusFilter("all");
                      setSelectedDate(null);
                      setPeriodMode("all");
                    }}
                    className="mt-1 px-4 py-2 rounded-full bg-[#F5F3FF]"
                  >
                    <Text className="text-xs font-bold text-[#6B4BDB]">
                      Reset Filters
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {Platform.OS === "ios" && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View className="flex-1 justify-end bg-black/50">
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setShowDatePicker(false)}
              className="flex-1"
            />
            <View className="bg-white rounded-t-3xl px-5 pt-5 pb-8 min-h-[320px] max-h-[380px]">
              <View className="flex-row justify-between items-center mb-3.5">
                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                  className="px-3 py-2 bg-gray-100 rounded-xl"
                >
                  <Text className="text-gray-500 font-semibold text-[13px]">
                    Cancel
                  </Text>
                </TouchableOpacity>
                <Text className="text-base font-extrabold text-gray-900">
                  Select Date
                </Text>
                <TouchableOpacity
                  onPress={applySelectedDate}
                  className="px-4 py-2 bg-[#6B4BDB] rounded-xl"
                >
                  <Text className="text-white font-bold text-[13px]">
                    Apply
                  </Text>
                </TouchableOpacity>
              </View>
              <Text className="text-gray-400 text-center text-xs mb-2">
                Select a date within your employment period
              </Text>
              <DateTimePicker
                value={getDateInRange(tempSelectedDate)}
                mode="date"
                display="spinner"
                minimumDate={minAllowedDate}
                maximumDate={maxAllowedDate}
                themeVariant="light"
                onChange={(_, date) => {
                  if (date) setTempSelectedDate(date);
                }}
                className="h-[180px] w-full"
              />
            </View>
          </View>
        </Modal>
      )}

      {Platform.OS === "android" && showDatePicker && (
        <DateTimePicker
          value={getDateInRange(tempSelectedDate)}
          mode="date"
          display="calendar"
          minimumDate={minAllowedDate}
          maximumDate={maxAllowedDate}
          onChange={onAndroidDateChange}
        />
      )}

      <Modal
        visible={showExportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View className="flex-1 justify-center items-center bg-black/45 p-5">
          <View className="w-full max-w-[380px] bg-white rounded-2xl p-4 items-center">
            <Text className="text-[17px] font-extrabold text-gray-900 mb-3">
              Export Leave Records
            </Text>
            <TouchableOpacity
              className="w-full py-3 rounded-xl mt-2 items-center bg-[#6B4BDB]"
              onPress={exportToCSV}
            >
              <Text className="text-white font-bold">Export as CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="w-full py-3 rounded-xl mt-2 items-center bg-blue-500"
              onPress={exportToExcel}
            >
              <Text className="text-white font-bold">Export as Excel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="w-full py-3 rounded-xl mt-2 items-center bg-red-500"
              onPress={exportToPDF}
            >
              <Text className="text-white font-bold">Export Summary</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="w-full py-3 rounded-xl mt-2 items-center bg-gray-500"
              onPress={() => setShowExportModal(false)}
            >
              <Text className="text-white font-bold">Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

export default EmployeeLeaveScreen;