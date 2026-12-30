import React, {
  useState,
  useEffect,
  useMemo,
  useRef,
  useCallback,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  FlatList,
  Image,
  Alert,
  RefreshControl,
  TextInput,
  Platform,
  Animated,
  Modal,
  Share,
  StatusBar,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Haptics from "expo-haptics";
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  Search,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Minus,
  X,
  RotateCcw,
  Navigation,
  Download,
} from "lucide-react-native";
import {
  useNavigation,
  useRoute,
  RouteProp,
  NavigationProp,
} from "@react-navigation/native";
import { RootStackParamList } from "../navigation/AppNavigator";
import { SafeAreaView } from "react-native-safe-area-context";

const API_URL = "https://employ-trac.onrender.com";
const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8dXNlcnxlbnwwfHwwfHx8MA%3D%3D";

interface AttendanceRecord {
  _id: string;
  employee: {
    _id: string;
    name: string;
    email: string;
    profilePicture?: string;
  };
  date: string;
  checkInTime: string;
  checkOutTime: string;
  location?: {
    latitude: number;
    longitude: number;
    address: string;
  };
  totalHours: number;
  status: string;
  createdAt: string;
  updatedAt: string;
}

type EmployeeAttendanceHistoryParams = {
  employeeId: string;
  employeeName?: string;
};

const toLocalYMD = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const softHaptic = () => {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};

const SkeletonCard = () => {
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
      className="bg-white rounded-2xl p-4 mb-3.5 border border-[#E5E0FF]"
    >
      <View className="flex-row items-center justify-between mb-3">
        <View className="flex-row items-center flex-1">
          <View className="w-12 h-12 rounded-full bg-[#EEF0FF]" />
          <View className="ml-3 flex-1 gap-2">
            <View className="h-4 w-36 rounded-md bg-[#EEF0FF]" />
            <View className="h-3 w-44 rounded-md bg-gray-100" />
          </View>
        </View>
        <View className="h-7 w-20 rounded-full bg-[#EEF0FF]" />
      </View>
      <View className="h-20 w-full rounded-xl bg-[#F5F3FF] mb-3" />
      <View className="h-11 w-full rounded-xl bg-[#EEF0FF]" />
    </Animated.View>
  );
};

const EmployeeAttendanceHistoryScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();
  const route =
    useRoute<RouteProp<Record<string, EmployeeAttendanceHistoryParams>, string>>();

  const employeeId = route.params?.employeeId;
  const routeEmployeeName = route.params?.employeeName;

  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [tempStartDate, setTempStartDate] = useState<Date>(new Date());
  const [tempEndDate, setTempEndDate] = useState<Date>(new Date());
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);

  const startDateString = startDate ? toLocalYMD(startDate) : "";
  const endDateString = endDate ? toLocalYMD(endDate) : "";

  const fetchEmployeeAttendance = useCallback(
    async (isPull = false) => {
      try {
        if (isPull) setRefreshing(true);
        else setLoading(true);

        if (!employeeId) {
          setAttendanceRecords([]);
          Alert.alert("Error", "Employee ID is missing.");
          return;
        }

        const token = await AsyncStorage.getItem("token");
        const headers = token
          ? { Authorization: `Bearer ${token}` }
          : undefined;

        const dateParams =
          startDateString && endDateString
            ? `?startDate=${startDateString}&endDate=${endDateString}`
            : "";

        let records: AttendanceRecord[] = [];
        const empUrl = `${API_URL}/attendance/employee/${employeeId}${dateParams}`;
        const empRes = await fetch(empUrl, { headers });

        if (empRes.ok) {
          const empBody = await empRes.json();
          const rawList = Array.isArray(empBody)
            ? empBody
            : Array.isArray(empBody?.data)
              ? empBody.data
              : [];
          records = rawList;
        } else {
          const adminUrl = `${API_URL}/admin/all-attendance${dateParams}`;
          const adminRes = await fetch(adminUrl, { headers });
          if (!adminRes.ok) throw new Error(`Status ${adminRes.status}`);
          const adminBody = await adminRes.json();
          if (adminBody && adminBody.success && Array.isArray(adminBody.data)) {
            records = adminBody.data.filter(
              (rec: AttendanceRecord) =>
                String(rec.employee?._id || "") === String(employeeId)
            );
          } else {
            throw new Error("Invalid response data");
          }
        }

        const scoped = records.filter((rec) => {
          const recEmpId =
            typeof rec.employee === "string"
              ? rec.employee
              : rec.employee?._id;
          if (recEmpId && String(recEmpId) !== String(employeeId)) {
            return false;
          }
          if (startDateString && endDateString) {
            const key = toLocalYMD(new Date(rec.date));
            if (key < startDateString || key > endDateString) return false;
          }
          return true;
        });

        setAttendanceRecords(scoped);
      } catch (error) {
        console.error("Error fetching employee attendance records:", error);
        Alert.alert("Error", "Failed to fetch attendance records");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [employeeId, startDateString, endDateString]
  );

  useEffect(() => {
    fetchEmployeeAttendance(false);
  }, [fetchEmployeeAttendance]);

  const employeeDisplayName = useMemo(() => {
    if (routeEmployeeName) return routeEmployeeName;
    const first = attendanceRecords[0]?.employee;
    if (typeof first === "object" && first?.name) return first.name;
    return "Employee";
  }, [routeEmployeeName, attendanceRecords]);

  const filteredRecords = useMemo(() => {
    let filtered = attendanceRecords;

    if (activeFilter !== "all") {
      filtered = filtered.filter(
        (record) => String(record.status || "").toLowerCase() === activeFilter
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      filtered = filtered.filter((record) => {
        const dateLabel = new Date(record.date)
          .toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          })
          .toLowerCase();
        return (
          String(record.status || "").toLowerCase().includes(q) ||
          String(record.location?.address || "").toLowerCase().includes(q) ||
          dateLabel.includes(q)
        );
      });
    }

    return filtered;
  }, [attendanceRecords, activeFilter, searchQuery]);

  const summaryCounts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    for (const r of attendanceRecords) {
      const s = String(r.status || "").toLowerCase();
      if (s === "present") present += 1;
      else if (s === "late") late += 1;
      else if (s === "absent") absent += 1;
    }
    return { total: attendanceRecords.length, present, late, absent };
  }, [attendanceRecords]);

  const handleOpenEndDatePicker = () => {
    if (!startDate) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
        () => {}
      );
      Alert.alert("Start Date Required");
      return;
    }
    softHaptic();
    const base = endDate && endDate >= startDate ? endDate : startDate;
    setTempEndDate(base);
    setShowEndDatePicker(true);
  };

  const applyStartDate = (selected: Date) => {
    const clean = new Date(
      selected.getFullYear(),
      selected.getMonth(),
      selected.getDate()
    );
    setStartDate(clean);
    if (endDate && endDate < clean) {
      setEndDate(undefined);
    }
  };

  const applyEndDate = (selected: Date) => {
    const clean = new Date(
      selected.getFullYear(),
      selected.getMonth(),
      selected.getDate()
    );
    if (startDate && clean < startDate) {
      Alert.alert("Invalid End Date");
      return;
    }
    setEndDate(clean);
  };

  const resetDateRange = () => {
    softHaptic();
    setStartDate(undefined);
    setEndDate(undefined);
  };

  const exportAttendanceCsv = async () => {
    softHaptic();
    if (filteredRecords.length === 0) {
      Alert.alert("No Records");
      return;
    }
    try {
      const header =
        "Employee,Email,Date,Status,CheckIn,CheckOut,Hours,Address\n";
      const rows = filteredRecords
        .map((r) =>
          [
            `"${(r.employee?.name || employeeDisplayName).replace(/"/g, '""')}"`,
            `"${(r.employee?.email || "").replace(/"/g, '""')}"`,
            `"${toLocalYMD(new Date(r.date))}"`,
            `"${r.status || ""}"`,
            `"${r.checkInTime || ""}"`,
            `"${r.checkOutTime || ""}"`,
            `${r.totalHours || 0}`,
            `"${(r.location?.address || "").replace(/"/g, '""')}"`,
          ].join(",")
        )
        .join("\n");

      const fileUri = `${FileSystem.cacheDirectory}attendance_${employeeId || "employee"}_${toLocalYMD(new Date())}.csv`;
      await FileSystem.writeAsStringAsync(fileUri, header + rows, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUri, { mimeType: "text/csv" });
      } else {
        await Share.share({ message: header + rows, title: "Attendance CSV" });
      }
    } catch {
      Alert.alert("Export Failed");
    }
  };

  const getStatusIcon = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "present":
        return <CheckCircle size={16} color="#10B981" />;
      case "absent":
        return <XCircle size={16} color="#EF4444" />;
      case "late":
        return <AlertTriangle size={16} color="#F59E0B" />;
      case "half-day":
        return <Minus size={16} color="#7B61FF" />;
      default:
        return <Clock size={16} color="#6B7280" />;
    }
  };

  const getStatusBadgeStyle = (status: string) => {
    switch (String(status || "").toLowerCase()) {
      case "present":
        return {
          bg: "bg-emerald-50 border-emerald-200",
          text: "text-emerald-700",
        };
      case "absent":
        return { bg: "bg-red-50 border-red-200", text: "text-red-700" };
      case "late":
        return { bg: "bg-amber-50 border-amber-200", text: "text-amber-700" };
      case "half-day":
        return {
          bg: "bg-[#EEF0FF] border-[#D8D0F7]",
          text: "text-[#6B4BDB]",
        };
      default:
        return { bg: "bg-gray-100 border-gray-200", text: "text-gray-700" };
    }
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return "N/A";
    if (typeof timeString === "string" && timeString.includes(":")) {
      const [hours, minutes] = timeString.split(":").map(Number);
      if (!Number.isNaN(hours) && !Number.isNaN(minutes)) {
        const date = new Date();
        date.setHours(hours, minutes, 0, 0);
        return date.toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        });
      }
    }
    const date = new Date(timeString);
    if (Number.isNaN(date.getTime())) return "N/A";
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const renderAttendanceItem = ({ item }: { item: AttendanceRecord }) => {
    const statusLower = String(item.status || "pending").toLowerCase();
    const badge = getStatusBadgeStyle(statusLower);
    const empName = item.employee?.name || employeeDisplayName;
    const empEmail = item.employee?.email || "";
    const empId =
      typeof item.employee === "string" ? item.employee : item.employee?._id;

    return (
      <View className="bg-white rounded-2xl p-4 mb-3.5 border border-[#E5E0FF] shadow-sm">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-row items-center flex-1 mr-2">
            <Image
              source={{
                uri: item.employee?.profilePicture
                  ? `${API_URL}/${item.employee.profilePicture}`
                  : DEFAULT_AVATAR,
              }}
              className="w-12 h-12 rounded-full border-2 border-[#EEF0FF]"
            />
            <View className="ml-3 flex-1">
              <Text
                className="font-bold text-gray-900 text-base"
                numberOfLines={1}
              >
                {empName}
              </Text>
              <Text className="text-gray-500 text-xs" numberOfLines={1}>
                {empEmail}
              </Text>
            </View>
          </View>

          <View
            className={`flex-row items-center px-2.5 py-1 rounded-full border ${badge.bg}`}
          >
            {getStatusIcon(statusLower)}
            <Text className={`ml-1 text-xs font-bold ${badge.text}`}>
              {statusLower.charAt(0).toUpperCase() + statusLower.slice(1)}
            </Text>
          </View>
        </View>

        <View className="bg-[#EEF0FF] rounded-xl p-3 mb-3 border border-[#DDD6FE]">
          <Text className="text-[#263B80] font-semibold text-sm">
            {new Date(item.date).toLocaleDateString("en-IN", {
              weekday: "short",
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </Text>

          <View className="flex-row items-center mt-1.5">
            <Clock size={14} color="#6B4BDB" />
            <Text className="text-gray-700 text-xs ml-1.5">
              In: {formatTime(item.checkInTime)} • Out:{" "}
              {formatTime(item.checkOutTime)}
            </Text>
          </View>

          {item.totalHours > 0 && (
            <Text className="text-gray-700 text-xs mt-1 font-medium">
              Total Hours: {item.totalHours.toFixed(2)}h
            </Text>
          )}

          {item.location?.address ? (
            <View className="flex-row items-center mt-1.5">
              <MapPin size={14} color="#6B4BDB" />
              <Text
                className="text-gray-700 text-xs ml-1.5 flex-1"
                numberOfLines={1}
              >
                {item.location.address}
              </Text>
            </View>
          ) : null}
        </View>

        <View className="flex-row gap-2.5">
          <TouchableOpacity
            activeOpacity={0.85}
            className="flex-1 bg-[#7B61FF] py-3 rounded-xl items-center"
            onPress={() => {
              softHaptic();
              navigation.navigate("AttendanceDetail", {
                attendanceId: item._id,
              });
            }}
          >
            <Text className="text-white font-bold text-sm">View Details</Text>
          </TouchableOpacity>

          {empId && (
            <TouchableOpacity
              activeOpacity={0.85}
              className="px-3.5 py-3 rounded-xl bg-[#EEF0FF] border border-[#D8D0F7] items-center justify-center"
              onPress={() => {
                softHaptic();
                (navigation as any).navigate("AttendanceDetail", {
                  attendanceId: item._id,
                  employeeId: empId,
                  employeeName: empName,
                  focusDate: toLocalYMD(new Date(item.date)),
                });
              }}
            >
              <Navigation size={16} color="#6B4BDB" />
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  const filterButtons = [
    { key: "all", label: "All" },
    { key: "present", label: "Present" },
    { key: "absent", label: "Absent" },
    { key: "late", label: "Late" },
    { key: "half-day", label: "Half-day" },
  ];

  const isEndDateDisabled = !startDate;

  return (
    <>
      <StatusBar
        barStyle="light-content"
        backgroundColor="#7B61FF"
        translucent={false}
      />

      <SafeAreaView
        edges={["top"]}
        style={{ flex: 1, backgroundColor: "#7B61FF" }}
        className="flex-1 bg-[#7B61FF]"
      >
        <View className="flex-1 bg-[#F5F3FF]">
          {/* Lavender / Purple Header */}
          <View
            style={{ backgroundColor: "#7B61FF" }}
            className="bg-[#7B61FF] pt-3 pb-5 px-4 rounded-b-3xl shadow-md"
          >
            <View className="flex-row items-center justify-between mb-4">
              <View className="flex-row items-center flex-1 mr-2">
                <TouchableOpacity
                  onPress={() => {
                    softHaptic();
                    navigation.goBack();
                  }}
                  className="w-10 h-10 rounded-full bg-white/15 items-center justify-center mr-3"
                >
                  <ArrowLeft size={22} color="#FFFFFF" />
                </TouchableOpacity>
                <View className="flex-1">
                  <Text
                    className="text-2xl font-bold text-white"
                    numberOfLines={1}
                  >
                    {employeeDisplayName}
                  </Text>
                  <Text className="text-[#EEF0FF] text-xs">
                    {summaryCounts.total} total • {summaryCounts.present}{" "}
                    present • {summaryCounts.late} late
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={exportAttendanceCsv}
                className="w-10 h-10 rounded-full bg-[#EEF0FF] items-center justify-center"
              >
                <Download size={18} color="#6B4BDB" />
              </TouchableOpacity>
            </View>

            {/* Search Bar */}
            <View className="relative mb-3.5">
              <TextInput
                className="bg-white rounded-xl pl-11 pr-10 py-3 text-gray-800 text-sm"
                placeholder="Search by date, status, or address..."
                placeholderTextColor="#9CA3AF"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
              <View className="absolute left-3.5 top-3.5">
                <Search size={18} color="#7B61FF" />
              </View>
              {searchQuery.length > 0 && (
                <TouchableOpacity
                  onPress={() => setSearchQuery("")}
                  className="absolute right-3 top-3 p-0.5 rounded-full bg-[#EEF0FF]"
                >
                  <X size={15} color="#6B4BDB" />
                </TouchableOpacity>
              )}
            </View>

            {/* Date Range Card */}
            <View className="bg-[#EEF0FF] rounded-2xl p-3 border border-[#D8D0F7]">
              <View className="flex-row items-center justify-between mb-2">
                <Text className="text-xs font-bold text-[#263B80] uppercase tracking-wider">
                  Date Range Filter
                </Text>
                {(startDate || endDate) && (
                  <TouchableOpacity
                    onPress={resetDateRange}
                    className="flex-row items-center bg-white px-2.5 py-1 rounded-full border border-[#D8D0F7]"
                  >
                    <RotateCcw size={12} color="#6B4BDB" />
                    <Text className="text-[11px] font-bold text-[#6B4BDB] ml-1">
                      Reset
                    </Text>
                  </TouchableOpacity>
                )}
              </View>

              <View className="flex-row gap-2.5">
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => {
                    softHaptic();
                    setTempStartDate(startDate || new Date());
                    setShowStartDatePicker(true);
                  }}
                  className="flex-1 bg-white border border-[#D8D0F7] rounded-xl px-3 py-2.5 flex-row items-center"
                >
                  <Calendar size={17} color="#6B4BDB" />
                  <View className="ml-2 flex-1">
                    <Text className="text-[10px] font-semibold text-[#6B4BDB]">
                      START DATE
                    </Text>
                    <Text
                      className="text-xs font-bold text-gray-900 mt-0.5"
                      numberOfLines={1}
                    >
                      {startDateString || "Select start"}
                    </Text>
                  </View>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={isEndDateDisabled ? 1 : 0.85}
                  onPress={handleOpenEndDatePicker}
                  className={`flex-1 rounded-xl px-3 py-2.5 flex-row items-center border ${
                    isEndDateDisabled
                      ? "bg-white/60 border-purple-200 opacity-60"
                      : "bg-white border-[#D8D0F7]"
                  }`}
                >
                  <Calendar
                    size={17}
                    color={isEndDateDisabled ? "#9CA3AF" : "#6B4BDB"}
                  />
                  <View className="ml-2 flex-1">
                    <Text
                      className={`text-[10px] font-semibold ${
                        isEndDateDisabled ? "text-gray-400" : "text-[#6B4BDB]"
                      }`}
                    >
                      END DATE
                    </Text>
                    <Text
                      className={`text-xs font-bold mt-0.5 ${
                        isEndDateDisabled ? "text-gray-400" : "text-gray-900"
                      }`}
                      numberOfLines={1}
                    >
                      {endDateString ||
                        (isEndDateDisabled ? "Pick start first" : "Select end")}
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Status Filter Pills */}
          <View className="px-4 pt-3.5 pb-1">
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row">
                {filterButtons.map((filter) => {
                  const active = activeFilter === filter.key;
                  return (
                    <TouchableOpacity
                      key={filter.key}
                      onPress={() => {
                        softHaptic();
                        setActiveFilter(filter.key);
                      }}
                      className={`mr-2 px-4 py-2 rounded-full border ${
                        active
                          ? "bg-[#6B4BDB] border-[#6B4BDB]"
                          : "bg-[#EEF0FF] border-[#D8D0F7]"
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold ${
                          active ? "text-white" : "text-[#263B80]"
                        }`}
                      >
                        {filter.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>
          </View>

          {/* iOS Start Date Modal */}
          {Platform.OS === "ios" && (
            <Modal
              visible={showStartDatePicker}
              transparent
              animationType="slide"
              onRequestClose={() => setShowStartDatePicker(false)}
            >
              <View className="flex-1 justify-end bg-black/45">
                <View className="bg-white rounded-t-3xl p-4 border-t-2 border-[#7B61FF]">
                  <View className="flex-row justify-between items-center mb-2">
                    <TouchableOpacity
                      onPress={() => setShowStartDatePicker(false)}
                    >
                      <Text className="text-gray-500 font-semibold">Cancel</Text>
                    </TouchableOpacity>
                    <Text className="font-bold text-[#263B80]">
                      Select Start Date
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        softHaptic();
                        applyStartDate(tempStartDate);
                        setShowStartDatePicker(false);
                      }}
                    >
                      <Text className="text-[#6B4BDB] font-bold">Apply</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={tempStartDate}
                    mode="date"
                    display="spinner"
                    themeVariant="light"
                    textColor="#263B80"
                    maximumDate={new Date()}
                    onChange={(_, d) => d && setTempStartDate(d)}
                  />
                </View>
              </View>
            </Modal>
          )}

          {/* iOS End Date Modal */}
          {Platform.OS === "ios" && (
            <Modal
              visible={showEndDatePicker}
              transparent
              animationType="slide"
              onRequestClose={() => setShowEndDatePicker(false)}
            >
              <View className="flex-1 justify-end bg-black/45">
                <View className="bg-white rounded-t-3xl p-4 border-t-2 border-[#7B61FF]">
                  <View className="flex-row justify-between items-center mb-2">
                    <TouchableOpacity
                      onPress={() => setShowEndDatePicker(false)}
                    >
                      <Text className="text-gray-500 font-semibold">Cancel</Text>
                    </TouchableOpacity>
                    <Text className="font-bold text-[#263B80]">
                      Select End Date
                    </Text>
                    <TouchableOpacity
                      onPress={() => {
                        softHaptic();
                        applyEndDate(tempEndDate);
                        setShowEndDatePicker(false);
                      }}
                    >
                      <Text className="text-[#6B4BDB] font-bold">Apply</Text>
                    </TouchableOpacity>
                  </View>
                  <DateTimePicker
                    value={tempEndDate}
                    mode="date"
                    display="spinner"
                    themeVariant="light"
                    textColor="#263B80"
                    minimumDate={startDate}
                    maximumDate={new Date()}
                    onChange={(_, d) => d && setTempEndDate(d)}
                  />
                </View>
              </View>
            </Modal>
          )}

          {/* Android Start Date Picker */}
          {Platform.OS === "android" && showStartDatePicker && (
            <DateTimePicker
              value={tempStartDate}
              mode="date"
              display="calendar"
              themeVariant="light"
              maximumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowStartDatePicker(false);
                if (event.type === "set" && selectedDate) {
                  softHaptic();
                  applyStartDate(selectedDate);
                }
              }}
            />
          )}

          {/* Android End Date Picker */}
          {Platform.OS === "android" && showEndDatePicker && (
            <DateTimePicker
              value={tempEndDate}
              mode="date"
              display="calendar"
              themeVariant="light"
              minimumDate={startDate}
              maximumDate={new Date()}
              onChange={(event, selectedDate) => {
                setShowEndDatePicker(false);
                if (event.type === "set" && selectedDate) {
                  softHaptic();
                  applyEndDate(selectedDate);
                }
              }}
            />
          )}

          <ScrollView
            className="flex-1 px-4 py-3.5"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchEmployeeAttendance(true)}
                tintColor="#7B61FF"
                colors={["#7B61FF"]}
              />
            }
          >
            {loading ? (
              <>
                <SkeletonCard />
                <SkeletonCard />
                <SkeletonCard />
              </>
            ) : filteredRecords.length === 0 ? (
              <View className="bg-white rounded-2xl p-8 items-center border border-[#E5E0FF]">
                <Text className="text-[#263B80] font-semibold">
                  No attendance records found
                </Text>
              </View>
            ) : (
              <FlatList
                data={filteredRecords}
                renderItem={renderAttendanceItem}
                keyExtractor={(item) => item._id}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </>
  );
};

export default EmployeeAttendanceHistoryScreen;