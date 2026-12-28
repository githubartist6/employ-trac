import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  TextInput,
  Modal,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Download,
  Users,
  Clock,
  Target,
  FileText,
  ChevronRight,
  IndianRupee,
  Search,
  X,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  BarChart3,
  PieChart,
  Filter,
  Award,
  CheckCircle2,
  Info,
  RefreshCw,
} from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const API_BASE_URL = "https://employ-trac.onrender.com";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  violet: "#5B3BFF",
  blue: "#4F6BED",
  background: "#F4F6FC",
  lavender: "#EEF0FF",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
  green: "#15803D",
  orange: "#EA8A25",
  red: "#DC5454",
};

const emptyAttendance = {
  trends: [],
  peak: { day: "N/A", value: 0 },
  low: { day: "N/A", value: 0 },
};

const emptyLeave = {
  data: [],
  highest: { month: "N/A", value: 0 },
  average: 0,
};

const emptyExpense = {
  expenseData: [],
  totalAmount: 0,
};

const emptyTasks = {
  data: [],
  best: { month: "N/A", value: 0 },
  average: 0,
};

const isValidDate = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

const toNumber = (value: any) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (value: any) => {
  const amount = toNumber(value);

  return `₹${amount.toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
};

const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
  const bytes = new Uint8Array(buffer);
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let result = "";
  let i = 0;

  for (; i + 2 < bytes.length; i += 3) {
    result +=
      chars[bytes[i] >> 2] +
      chars[((bytes[i] & 3) << 4) | (bytes[i + 1] >> 4)] +
      chars[((bytes[i + 1] & 15) << 2) | (bytes[i + 2] >> 6)] +
      chars[bytes[i + 2] & 63];
  }

  if (i < bytes.length) {
    result += chars[bytes[i] >> 2];

    if (i + 1 < bytes.length) {
      result +=
        chars[((bytes[i] & 3) << 4) | (bytes[i + 1] >> 4)] +
        chars[(bytes[i + 1] & 15) << 2] +
        "=";
    } else {
      result += (chars[(bytes[i] & 3) << 4]) + "==";
    }
  }

  return result;
};

const SectionTitle = ({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) => (
  <View className="mb-4">
    <Text className="text-lg font-bold" style={{ color: COLORS.text }}>
      {title}
    </Text>
    {subtitle ? (
      <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
        {subtitle}
      </Text>
    ) : null}
  </View>
);

export default function ReportsAnalytics() {
  const [dateRange, setDateRange] = useState("last_week");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [reportType, setReportType] = useState("attendance");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportLoading, setExportLoading] = useState<string | null>(null);

  const [attendanceData, setAttendanceData] = useState<any>(emptyAttendance);
  const [leaveData, setLeaveData] = useState<any>(emptyLeave);
  const [expenseData, setExpenseData] = useState<any>(emptyExpense);
  const [taskData, setTaskData] = useState<any>(emptyTasks);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [keyMetrics, setKeyMetrics] = useState<any>(null);

  const [reportSearch, setReportSearch] = useState("");
  const [recentFilter, setRecentFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [showReportModal, setShowReportModal] = useState(false);

  const getDateParams = () => {
    if (dateRange === "custom") {
      return `range=custom&startDate=${encodeURIComponent(
        startDate
      )}&endDate=${encodeURIComponent(endDate)}`;
    }

    return `range=${dateRange}`;
  };

  const fetchAnalyticsData = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Login Required", "Please login again.");
        return;
      }

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const query = getDateParams();

      const endpoints = [
        "attendance-trends",
        "leave-utilization",
        "expense-distribution",
        "task-metrics",
        "key-metrics",
        "recent-reports",
      ];

      const responses = await Promise.all(
        endpoints.map((endpoint) =>
          fetch(`${API_BASE_URL}/analytics/${endpoint}?${query}`, {
            method: "GET",
            headers,
          })
        )
      );

      const results = await Promise.all(
        responses.map(async (response) => {
          const contentType = response.headers.get("content-type") || "";

          if (!response.ok) {
            const message = contentType.includes("application/json")
              ? (await response.json()).message
              : await response.text();

            throw new Error(message || "Analytics API request failed");
          }

          if (!contentType.includes("application/json")) {
            throw new Error(
              "Server returned an invalid response. Please check backend deployment."
            );
          }

          return response.json();
        })
      );

      setAttendanceData(results[0] || emptyAttendance);
      setLeaveData(results[1] || emptyLeave);
      setExpenseData(results[2] || emptyExpense);
      setTaskData(results[3] || emptyTasks);
      setKeyMetrics(results[4] || null);

      setRecentReports(Array.isArray(results[5]) ? results[5] : []);
    } catch (error) {
      console.error("Analytics fetch error:", error);

      Alert.alert(
        "Analytics Error",
        error instanceof Error
          ? error.message
          : "Unable to load analytics data"
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (dateRange === "custom") {
      if (!isValidDate(startDate) || !isValidDate(endDate)) {
        setLoading(false);
        return;
      }

      if (startDate > endDate) {
        setLoading(false);
        return;
      }
    }

    fetchAnalyticsData();
  }, [dateRange, startDate, endDate]);

  const handleRefresh = () => {
    if (
      dateRange === "custom" &&
      (!isValidDate(startDate) ||
        !isValidDate(endDate) ||
        startDate > endDate)
    ) {
      Alert.alert("Invalid Date", "Please select a valid date range.");
      return;
    }

    fetchAnalyticsData(true);
  };

  const handleExport = async (format: string) => {
    try {
      setExportLoading(format);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Login Required", "Please login again.");
        return;
      }

      if (
        dateRange === "custom" &&
        (!isValidDate(startDate) ||
          !isValidDate(endDate) ||
          startDate > endDate)
      ) {
        Alert.alert(
          "Invalid Date",
          "Please enter a valid start date and end date."
        );
        return;
      }

      const response = await fetch(`${API_BASE_URL}/analytics/export-report`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reportType,
          format,
          range: dateRange,
          startDate,
          endDate,
        }),
      });

      if (!response.ok) {
        const contentType = response.headers.get("content-type") || "";
        let message = "Failed to generate report";

        if (contentType.includes("application/json")) {
          const result = await response.json();
          message = result.message || message;
        } else {
          message = (await response.text()) || message;
        }

        throw new Error(message);
      }

      const arrayBuffer = await response.arrayBuffer();
      const base64 = arrayBufferToBase64(arrayBuffer);

      const extension = format === "excel" ? "xlsx" : format;
      const filename = `${reportType}_report_${Date.now()}.${extension}`;

      const mimeType =
        format === "pdf"
          ? "application/pdf"
          : format === "excel"
            ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            : "text/csv";

      const fileUri = `${FileSystem.cacheDirectory}${filename}`;

      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: "base64",
      });

      const saveToDevice = async () => {
        try {
          if (Platform.OS === "android") {
            const permission =
              await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();

            if (!permission.granted) {
              Alert.alert(
                "Permission Required",
                "Please select a folder to save your report."
              );
              return;
            }

            const destinationUri =
              await FileSystem.StorageAccessFramework.createFileAsync(
                permission.directoryUri,
                filename,
                mimeType
              );

            await FileSystem.writeAsStringAsync(destinationUri, base64, {
              encoding: "base64",
            });

            Alert.alert(
              "Download Complete",
              `${filename} saved successfully.`
            );
          } else {
            const available = await Sharing.isAvailableAsync();

            if (available) {
              await Sharing.shareAsync(fileUri, {
                mimeType,
                dialogTitle: "Save or Share Report",
              });
            } else {
              Alert.alert(
                "Not Available",
                "File sharing is not available on this device."
              );
            }
          }
        } catch (error) {
          console.error("Download error:", error);
          Alert.alert(
            "Download Failed",
            error instanceof Error ? error.message : "Unable to save report."
          );
        }
      };

      const shareFile = async () => {
        try {
          const available = await Sharing.isAvailableAsync();

          if (available) {
            await Sharing.shareAsync(fileUri, {
              mimeType,
              dialogTitle: "Share Report",
            });
          } else {
            Alert.alert(
              "Not Available",
              "Sharing is not available on this device."
            );
          }
        } catch (error) {
          console.error("Share error:", error);
          Alert.alert("Error", "Unable to share the report.");
        }
      };

      Alert.alert(
        "Export Successful",
        "Your report is ready. What would you like to do?",
        [
          {
            text: "Download",
            onPress: () => setTimeout(() => void saveToDevice(), 250),
          },
          {
            text: "Share",
            onPress: () => setTimeout(() => void shareFile(), 250),
          },
          {
            text: "Later",
            style: "cancel",
          },
        ]
      );
    } catch (error) {
      console.error("Export error:", error);

      Alert.alert(
        "Export Failed",
        error instanceof Error ? error.message : "Unable to export report"
      );
    } finally {
      setExportLoading(null);
    }
  };

  // Derived analytics: calculated only from data already returned by APIs.
  const attendanceValues = useMemo(
    () =>
      (attendanceData.trends || []).map((item: any) =>
        toNumber(item.value)
      ),
    [attendanceData]
  );

  const calculatedAttendanceAverage = useMemo(() => {
    if (!attendanceValues.length) return 0;

    return (
      attendanceValues.reduce((sum: number, value: number) => sum + value, 0) /
      attendanceValues.length
    );
  }, [attendanceValues]);
  const overviewAttendance = calculatedAttendanceAverage;

  const attendanceChange = useMemo(() => {
    if (attendanceValues.length < 2) return null;

    const first = attendanceValues[0];
    const last = attendanceValues[attendanceValues.length - 1];

    return {
      value: Math.abs(last - first).toFixed(1),
      improved: last >= first,
    };
  }, [attendanceValues]);

  const expenseCategories = useMemo(() => {
    return [...(expenseData.expenseData || [])].sort(
      (a: any, b: any) => toNumber(b.amount) - toNumber(a.amount)
    );
  }, [expenseData]);

  const topExpense = expenseCategories[0];
  const lowestExpense = expenseCategories[expenseCategories.length - 1];

  const filteredReports = useMemo(() => {
    const search = reportSearch.trim().toLowerCase();

    return recentReports.filter((report) => {
      const matchesSearch =
        !search ||
        String(report.title || "").toLowerCase().includes(search) ||
        String(report.type || "").toLowerCase().includes(search);

      const matchesType =
        recentFilter === "all" ||
        String(report.type || "").toLowerCase() === recentFilter;

      return matchesSearch && matchesType;
    });
  }, [recentReports, reportSearch, recentFilter]);

  const getReportLabel = (type: string) => {
    const labels: Record<string, string> = {
      attendance: "Attendance",
      leave: "Leave",
      expense: "Expenses",
      tasks: "Tasks",
    };

    return labels[type] || type || "Report";
  };

  const renderStatCard = (
    title: string,
    value: string,
    icon: React.ReactNode,
    background: string,
    subtitle?: string
  ) => (
    <View
      className="rounded-2xl p-4 mr-3"
      style={{
        width: 172,
        backgroundColor: background,
        shadowColor: "#263B80",
        shadowOpacity: 0.12,
        shadowRadius: 10,
        elevation: 3,
      }}
    >
      <View className="flex-row items-center justify-between mb-4">
        <View className="bg-white/20 p-2.5 rounded-xl">{icon}</View>
        <BarChart3 size={18} color="rgba(255,255,255,0.7)" />
      </View>

      <Text className="text-2xl font-bold text-white" numberOfLines={1}>
        {value}
      </Text>

      <Text className="text-sm font-semibold text-white mt-1">{title}</Text>

      {subtitle ? (
        <Text className="text-xs text-white/75 mt-1">{subtitle}</Text>
      ) : null}
    </View>
  );

  const renderEmptyState = (message: string) => (
    <View className="items-center py-10">
      <View
        className="p-4 rounded-2xl mb-3"
        style={{ backgroundColor: COLORS.lavender }}
      >
        <BarChart3 size={30} color={COLORS.purple} />
      </View>

      <Text className="text-sm font-semibold" style={{ color: COLORS.text }}>
        No data available
      </Text>

      <Text
        className="text-xs text-center mt-2 px-5"
        style={{ color: COLORS.muted }}
      >
        {message}
      </Text>
    </View>
  );

  const renderAttendanceChart = () => {
    const trends = attendanceData.trends || [];

    return (
      <View className="bg-white rounded-2xl p-5">
        <View className="flex-row items-center justify-between mb-5">
          <View>
            <Text className="text-base font-bold" style={{ color: COLORS.text }}>
              Attendance Trends
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Daily attendance overview
            </Text>
          </View>

          <View
            className="p-2 rounded-xl"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Users size={20} color={COLORS.purple} />
          </View>
        </View>

        {trends.length ? (
          <>
            <View className="flex-row justify-between mb-4">
              <View>
                <Text className="text-xs" style={{ color: COLORS.muted }}>
                  Average attendance
                </Text>
                <Text
                  className="text-2xl font-bold mt-1"
                  style={{ color: COLORS.navy }}
                >
                  {calculatedAttendanceAverage.toFixed(1)}%
                </Text>
              </View>

              {attendanceChange && (
                <View className="items-end">
                  <View className="flex-row items-center">
                    {attendanceChange.improved ? (
                      <TrendingUp size={15} color={COLORS.green} />
                    ) : (
                      <TrendingDown size={15} color={COLORS.red} />
                    )}

                    <Text
                      className="text-sm font-bold ml-1"
                      style={{
                        color: attendanceChange.improved
                          ? COLORS.green
                          : COLORS.red,
                      }}
                    >
                      {attendanceChange.value}%
                    </Text>
                  </View>

                  <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
                    First to last entry
                  </Text>
                </View>
              )}
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View
                className="flex-row items-end pt-5 pb-2"
                style={{ minHeight: 195 }}
              >
                {trends.map((item: any, index: number) => {
                  const value = Math.min(
                    100,
                    Math.max(0, toNumber(item.value))
                  );

                  return (
                    <View
                      key={item.date || index}
                      className="items-center justify-end mx-2"
                      style={{ width: 42 }}
                    >
                      <Text
                        className="text-xs font-bold mb-2"
                        style={{ color: COLORS.blue }}
                      >
                        {value}%
                      </Text>

                      <View
                        className="rounded-t-lg w-7"
                        style={{
                          height: Math.max(3, (value / 100) * 115),
                          backgroundColor:
                            value === toNumber(attendanceData.peak?.value)
                              ? COLORS.purple
                              : COLORS.blue,
                        }}
                      />

                      <Text
                        className="text-xs mt-2"
                        style={{ color: COLORS.muted }}
                      >
                        {item.day || item.date || "-"}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          </>
        ) : (
          renderEmptyState("No attendance trends found for this period.")
        )}

        <View
          className="flex-row mt-4 pt-4 border-t"
          style={{ borderColor: COLORS.border }}
        >
          <View className="flex-1">
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Highest attendance
            </Text>
            <Text
              className="text-sm font-bold mt-1"
              style={{ color: COLORS.green }}
            >
              {attendanceData.peak?.day || "N/A"} •{" "}
              {attendanceData.peak?.value || 0}%
            </Text>
          </View>

          <View className="flex-1">
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Lowest attendance
            </Text>
            <Text
              className="text-sm font-bold mt-1"
              style={{ color: COLORS.red }}
            >
              {attendanceData.low?.day || "N/A"} •{" "}
              {attendanceData.low?.value || 0}%
            </Text>
          </View>
        </View>
      </View>
    );
  };

  const renderLeaveChart = () => {
    const data = leaveData.data || [];

    const maxValue = Math.max(
      1,
      ...data.map((item: any) => toNumber(item.value))
    );

    return (
      <View className="bg-white rounded-2xl p-5">
        <View className="flex-row items-center justify-between mb-5">
          <View>
            <Text className="text-base font-bold" style={{ color: COLORS.text }}>
              Leave Utilization
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Monthly approved leave trends
            </Text>
          </View>

          <View
            className="p-2 rounded-xl"
            style={{ backgroundColor: "#EEF0FF" }}
          >
            <CalendarDays size={20} color={COLORS.purple} />
          </View>
        </View>

        <View className="flex-row mb-5">
          <View
            className="flex-1 rounded-xl p-3 mr-2"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Average
            </Text>
            <Text
              className="text-xl font-bold mt-1"
              style={{ color: COLORS.navy }}
            >
              {toNumber(leaveData.average).toFixed(1)}
            </Text>
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Days / month
            </Text>
          </View>

          <View
            className="flex-1 rounded-xl p-3 ml-2"
            style={{ backgroundColor: "#F2EEFF" }}
          >
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Highest month
            </Text>
            <Text
              className="text-base font-bold mt-1"
              style={{ color: COLORS.purple }}
              numberOfLines={1}
            >
              {leaveData.highest?.month || "N/A"}
            </Text>
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              {toNumber(leaveData.highest?.value)} days
            </Text>
          </View>
        </View>

        {data.length ? (
          data.map((item: any, index: number) => {
            const value = toNumber(item.value);
            const percentage = Math.min(100, (value / maxValue) * 100);

            return (
              <View key={index} className="mb-5">
                <View className="flex-row justify-between mb-2">
                  <Text className="text-sm font-medium" style={{ color: COLORS.text }}>
                    {item.month}
                  </Text>
                  <Text className="text-sm font-bold" style={{ color: COLORS.navy }}>
                    {value} days
                  </Text>
                </View>

                <View
                  className="rounded-full h-2.5"
                  style={{ backgroundColor: "#EEF0F5" }}
                >
                  <View
                    className="rounded-full h-2.5"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: COLORS.purple,
                    }}
                  />
                </View>
              </View>
            );
          })
        ) : (
          renderEmptyState("No approved leave utilization found.")
        )}
      </View>
    );
  };

  const renderExpenseChart = () => {
    const total = toNumber(expenseData.totalAmount);

    return (
      <View className="bg-white rounded-2xl p-5">
        <View className="flex-row items-center justify-between mb-5">
          <View>
            <Text className="text-base font-bold" style={{ color: COLORS.text }}>
              Expense Distribution
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Category-wise expense breakdown
            </Text>
          </View>

          <View
            className="p-2 rounded-xl"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <PieChart size={20} color={COLORS.purple} />
          </View>
        </View>

        <View
          className="rounded-2xl p-5 mb-5"
          style={{ backgroundColor: COLORS.navy }}
        >
          <Text className="text-xs text-white/70">Total Expenses</Text>

          <Text className="text-3xl font-bold text-white mt-2">
            {formatCurrency(total)}
          </Text>

          <View className="flex-row items-center mt-3">
            <IndianRupee size={14} color="#D8D5FF" />
            <Text className="text-xs text-white/70 ml-1">
              Based on available expense data
            </Text>
          </View>
        </View>

        {expenseCategories.length ? (
          <>
            {topExpense && (
              <View
                className="flex-row items-center p-3 rounded-xl mb-4"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <Award size={20} color={COLORS.purple} />

                <View className="flex-1 ml-3">
                  <Text className="text-xs" style={{ color: COLORS.muted }}>
                    Highest expense category
                  </Text>
                  <Text className="text-sm font-bold mt-1" style={{ color: COLORS.navy }}>
                    {topExpense.category}
                  </Text>
                </View>

                <Text className="text-sm font-bold" style={{ color: COLORS.purple }}>
                  {formatCurrency(topExpense.amount)}
                </Text>
              </View>
            )}

            {expenseCategories.map((item: any, index: number) => {
              const percentage = Math.min(
                100,
                Math.max(0, toNumber(item.percentage))
              );

              const colors = [
                COLORS.purple,
                COLORS.blue,
                COLORS.orange,
                COLORS.green,
                "#8B72D8",
                "#D16A9A",
              ];

              const color = colors[index % colors.length];

              return (
                <View key={index} className="mb-5">
                  <View className="flex-row justify-between items-center mb-2">
                    <View className="flex-row items-center flex-1">
                      <View
                        className="w-3 h-3 rounded-full mr-2"
                        style={{ backgroundColor: color }}
                      />
                      <Text
                        className="text-sm font-medium flex-1"
                        style={{ color: COLORS.text }}
                      >
                        {item.category}
                      </Text>
                    </View>

                    <Text className="text-sm font-bold" style={{ color: COLORS.navy }}>
                      {formatCurrency(item.amount)}
                    </Text>
                  </View>

                  <View
                    className="rounded-full h-2"
                    style={{ backgroundColor: "#EEF0F5" }}
                  >
                    <View
                      className="rounded-full h-2"
                      style={{
                        width: `${percentage}%`,
                        backgroundColor: color,
                      }}
                    />
                  </View>

                  <Text className="text-xs mt-1 text-right" style={{ color: COLORS.muted }}>
                    {percentage}% of total
                  </Text>
                </View>
              );
            })}

            {lowestExpense && expenseCategories.length > 1 && (
              <View
                className="pt-4 border-t"
                style={{ borderColor: COLORS.border }}
              >
                <Text className="text-xs" style={{ color: COLORS.muted }}>
                  Lowest expense category
                </Text>
                <Text className="text-sm font-bold mt-1" style={{ color: COLORS.green }}>
                  {lowestExpense.category} • {formatCurrency(lowestExpense.amount)}
                </Text>
              </View>
            )}
          </>
        ) : (
          renderEmptyState("No approved expenses in this period.")
        )}
      </View>
    );
  };

  const renderTaskChart = () => {
    const data = taskData.data || [];

    return (
      <View className="bg-white rounded-2xl p-5">
        <View className="flex-row items-center justify-between mb-5">
          <View>
            <Text className="text-base font-bold" style={{ color: COLORS.text }}>
              Task Performance
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Monthly task completion overview
            </Text>
          </View>

          <View
            className="p-2 rounded-xl"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Target size={20} color={COLORS.purple} />
          </View>
        </View>

        <View className="flex-row mb-5">
          <View
            className="flex-1 p-3 rounded-xl mr-2"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Average completion
            </Text>
            <Text className="text-2xl font-bold mt-1" style={{ color: COLORS.navy }}>
              {toNumber(taskData.average).toFixed(1)}%
            </Text>
          </View>

          <View
            className="flex-1 p-3 rounded-xl ml-2"
            style={{ backgroundColor: "#F2EEFF" }}
          >
            <Text className="text-xs" style={{ color: COLORS.muted }}>
              Best month
            </Text>
            <Text
              className="text-base font-bold mt-2"
              style={{ color: COLORS.purple }}
              numberOfLines={1}
            >
              {taskData.best?.month || "N/A"}
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              {toNumber(taskData.best?.value)}%
            </Text>
          </View>
        </View>

        {data.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View
              className="flex-row items-end pt-5 pb-2"
              style={{ minHeight: 190 }}
            >
              {data.map((item: any, index: number) => {
                const value = Math.min(
                  100,
                  Math.max(0, toNumber(item.value))
                );

                return (
                  <View
                    key={index}
                    className="items-center justify-end mx-2"
                    style={{ width: 55 }}
                  >
                    <Text
                      className="text-xs font-bold mb-2"
                      style={{ color: COLORS.purple }}
                    >
                      {value}%
                    </Text>

                    <View
                      className="rounded-t-lg w-9"
                      style={{
                        height: Math.max(3, (value / 100) * 115),
                        backgroundColor: COLORS.purple,
                      }}
                    />

                    <Text
                      className="text-xs mt-2"
                      style={{ color: COLORS.muted }}
                    >
                      {item.month}
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        ) : (
          renderEmptyState("No task metrics available for this period.")
        )}

        <View className="mt-4 pt-3 border-t" style={{ borderColor: COLORS.border }}>
          <Text className="text-xs" style={{ color: COLORS.muted }}>
            Completion is based on the current status of tasks created in each
            month.
          </Text>
        </View>
      </View>
    );
  };

  const renderInsights = () => {
    const insights: { title: string; description: string; icon: any; color: string }[] = [];

    if (reportType === "attendance") {
      if (attendanceData.trends?.length) {
        insights.push({
          title: "Attendance average",
          description: `Average attendance across the available trend entries is ${calculatedAttendanceAverage.toFixed(1)}%.`,
          icon: Users,
          color: COLORS.blue,
        });

        insights.push({
          title: "Highest attendance",
          description: `${attendanceData.peak?.day || "N/A"} recorded ${toNumber(attendanceData.peak?.value)}% attendance.`,
          icon: TrendingUp,
          color: COLORS.green,
        });

        insights.push({
          title: "Lowest attendance",
          description: `${attendanceData.low?.day || "N/A"} recorded ${toNumber(attendanceData.low?.value)}% attendance.`,
          icon: TrendingDown,
          color: COLORS.orange,
        });
      }
    }

    if (reportType === "leave") {
      if (leaveData.data?.length) {
        insights.push({
          title: "Highest leave month",
          description: `${leaveData.highest?.month || "N/A"} has ${toNumber(leaveData.highest?.value)} approved leave days.`,
          icon: CalendarDays,
          color: COLORS.purple,
        });

        insights.push({
          title: "Average leave utilization",
          description: `Average approved leave utilization is ${toNumber(leaveData.average).toFixed(1)} days per month.`,
          icon: Clock,
          color: COLORS.blue,
        });
      }
    }

    if (reportType === "expense") {
      if (expenseCategories.length) {
        insights.push({
          title: "Top expense category",
          description: `${topExpense.category} accounts for ${formatCurrency(topExpense.amount)}.`,
          icon: Award,
          color: COLORS.purple,
        });

        insights.push({
          title: "Total expenses",
          description: `Total approved expenses in the available data are ${formatCurrency(expenseData.totalAmount)}.`,
          icon: IndianRupee,
          color: COLORS.blue,
        });

        if (lowestExpense && expenseCategories.length > 1) {
          insights.push({
            title: "Lowest expense category",
            description: `${lowestExpense.category} has ${formatCurrency(lowestExpense.amount)}.`,
            icon: TrendingDown,
            color: COLORS.green,
          });
        }
      }
    }

    if (reportType === "tasks") {
      if (taskData.data?.length) {
        insights.push({
          title: "Best performing month",
          description: `${taskData.best?.month || "N/A"} achieved ${toNumber(taskData.best?.value)}% completion.`,
          icon: Award,
          color: COLORS.purple,
        });

        insights.push({
          title: "Average task completion",
          description: `Average monthly task completion is ${toNumber(taskData.average).toFixed(1)}%.`,
          icon: Target,
          color: COLORS.blue,
        });
      }
    }

    return (
      <View className="bg-white rounded-2xl p-5">
        <View className="flex-row items-center mb-4">
          <View
            className="p-2 rounded-xl mr-3"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Award size={20} color={COLORS.purple} />
          </View>

          <View className="flex-1">
            <Text className="text-base font-bold" style={{ color: COLORS.text }}>
              Smart Insights
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Observations from available analytics
            </Text>
          </View>
        </View>

        {insights.length ? (
          insights.map((insight, index) => {
            const Icon = insight.icon;

            return (
              <View
                key={index}
                className="flex-row items-start py-3"
                style={
                  index !== insights.length - 1
                    ? { borderBottomWidth: 1, borderColor: COLORS.border }
                    : {}
                }
              >
                <View
                  className="p-2 rounded-xl mr-3"
                  style={{ backgroundColor: `${insight.color}15` }}
                >
                  <Icon size={18} color={insight.color} />
                </View>

                <View className="flex-1">
                  <Text className="text-sm font-bold" style={{ color: COLORS.text }}>
                    {insight.title}
                  </Text>
                  <Text className="text-xs mt-1 leading-5" style={{ color: COLORS.muted }}>
                    {insight.description}
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <Text className="text-sm py-4" style={{ color: COLORS.muted }}>
            Insights will appear when analytics data is available.
          </Text>
        )}
      </View>
    );
  };

  const openReportDetails = (report: any) => {
    setSelectedReport(report);
    setShowReportModal(true);
  };

  const renderRecentReports = () => (
    <View className="bg-white rounded-2xl p-5">
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-base font-bold" style={{ color: COLORS.text }}>
            Recent Reports
          </Text>
          <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
            Browse your generated reports
          </Text>
        </View>

        <View
          className="p-2 rounded-xl"
          style={{ backgroundColor: COLORS.lavender }}
        >
          <FileText size={19} color={COLORS.purple} />
        </View>
      </View>

      <View
        className="flex-row items-center rounded-xl px-3 mb-4"
        style={{ backgroundColor: "#F5F6FA" }}
      >
        <Search size={18} color={COLORS.muted} />

        <TextInput
          value={reportSearch}
          onChangeText={setReportSearch}
          placeholder="Search reports..."
          placeholderTextColor={COLORS.muted}
          className="flex-1 py-3 px-2 text-sm"
          style={{ color: COLORS.text }}
        />

        {reportSearch.length > 0 && (
          <TouchableOpacity onPress={() => setReportSearch("")}>
            <X size={17} color={COLORS.muted} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {["all", "attendance", "leave", "expense", "tasks"].map((type) => (
          <TouchableOpacity
            key={type}
            onPress={() => setRecentFilter(type)}
            className="mr-2 px-4 py-2 rounded-full"
            style={{
              backgroundColor:
                recentFilter === type ? COLORS.navy : "#F1F2F7",
            }}
          >
            <Text
              className="text-xs font-semibold"
              style={{
                color: recentFilter === type ? "#FFFFFF" : COLORS.muted,
              }}
            >
              {type === "all" ? "All" : getReportLabel(type)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View className="mt-3">
        {filteredReports.length ? (
          filteredReports.map((report, index) => (
            <TouchableOpacity
              key={report._id || index}
              onPress={() => openReportDetails(report)}
              className="flex-row items-center py-4"
              style={
                index !== filteredReports.length - 1
                  ? { borderBottomWidth: 1, borderColor: COLORS.border }
                  : {}
              }
              activeOpacity={0.75}
            >
              <View
                className="p-3 rounded-xl mr-3"
                style={{ backgroundColor: COLORS.lavender }}
              >
                <FileText size={20} color={COLORS.purple} />
              </View>

              <View className="flex-1">
                <Text
                  className="text-sm font-bold"
                  style={{ color: COLORS.text }}
                  numberOfLines={1}
                >
                  {report.title || "Untitled Report"}
                </Text>

                <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
                  {report.date || "Date unavailable"} •{" "}
                  {getReportLabel(report.type)}
                </Text>

                <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
                  Hours worked: {report.hoursWorked || 0}
                </Text>
              </View>

              <View className="items-end">
                <View
                  className="px-2 py-1 rounded-lg"
                  style={{
                    backgroundColor:
                      String(report.status).toLowerCase() === "completed"
                        ? "#E8F5EE"
                        : COLORS.lavender,
                  }}
                >
                  <Text
                    className="text-xs font-semibold"
                    style={{
                      color:
                        String(report.status).toLowerCase() === "completed"
                          ? COLORS.green
                          : COLORS.navy,
                    }}
                  >
                    {report.status || "Available"}
                  </Text>
                </View>

                <ChevronRight size={17} color={COLORS.muted} style={{ marginTop: 8 }} />
              </View>
            </TouchableOpacity>
          ))
        ) : (
          <View className="items-center py-8">
            <FileText size={36} color="#C7CCDA" />
            <Text className="text-sm font-semibold mt-3" style={{ color: COLORS.text }}>
              No reports found
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Try another search or report category.
            </Text>
          </View>
        )}
      </View>

      <Text className="text-xs mt-3" style={{ color: COLORS.muted }}>
        Showing {filteredReports.length} of {recentReports.length} reports
      </Text>
    </View>
  );

  const renderExportSection = () => (
    <View className="bg-white rounded-2xl p-5">
      <View className="flex-row items-center mb-4">
        <View
          className="p-2 rounded-xl mr-3"
          style={{ backgroundColor: COLORS.lavender }}
        >
          <Download size={20} color={COLORS.purple} />
        </View>

        <View className="flex-1">
          <Text className="text-base font-bold" style={{ color: COLORS.text }}>
            Export Report
          </Text>
          <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
            Download or share your analytics
          </Text>
        </View>
      </View>

      <View className="flex-row">
        {[
          {
            key: "pdf",
            label: "PDF",
            background: "#EEF0FF",
            color: COLORS.blue,
          },
          {
            key: "excel",
            label: "Excel",
            background: "#F0EDFF",
            color: COLORS.purple,
          },
          {
            key: "csv",
            label: "CSV",
            background: "#EDF3FF",
            color: COLORS.navy,
          },
        ].map((item) => (
          <TouchableOpacity
            key={item.key}
            onPress={() => handleExport(item.key)}
            disabled={exportLoading !== null}
            activeOpacity={0.75}
            className="flex-1 items-center justify-center rounded-xl py-4 mx-1"
            style={{
              backgroundColor: item.background,
              opacity: exportLoading !== null && exportLoading !== item.key ? 0.5 : 1,
            }}
          >
            {exportLoading === item.key ? (
              <ActivityIndicator size="small" color={item.color} />
            ) : (
              <Download size={23} color={item.color} />
            )}

            <Text
              className="text-sm font-bold mt-2"
              style={{ color: item.color }}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <View
        className="rounded-xl p-3 mt-4"
        style={{ backgroundColor: "#F6F7FB" }}
      >
        <Text className="text-xs text-center" style={{ color: COLORS.muted }}>
          Exporting {getReportLabel(reportType)} •{" "}
          {dateRange.replace("_", " ").toUpperCase()}
        </Text>
      </View>
    </View>
  );

  const renderReportDetailsModal = () => (
    <Modal
      visible={showReportModal}
      transparent
      animationType="slide"
      onRequestClose={() => setShowReportModal(false)}
      statusBarTranslucent
    >
      <View
        className="flex-1 justify-end"
        style={{ backgroundColor: "rgba(17,24,39,0.48)" }}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowReportModal(false)}
          className="flex-1"
        />

        <View
          className="rounded-t-3xl p-5"
          style={{
            backgroundColor: "#FFFFFF",
            paddingBottom: Platform.OS === "ios" ? 34 : 24,
          }}
        >
          <View className="flex-row items-center justify-between mb-5">
            <View>
              <Text className="text-lg font-bold" style={{ color: COLORS.text }}>
                Report Details
              </Text>
              <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
                Report information
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => setShowReportModal(false)}
              className="p-2 rounded-full"
              style={{ backgroundColor: "#F1F2F7" }}
            >
              <X size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          <View
            className="p-4 rounded-2xl mb-4"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <FileText size={25} color={COLORS.purple} />

            <Text
              className="text-base font-bold mt-3"
              style={{ color: COLORS.navy }}
            >
              {selectedReport?.title || "Untitled Report"}
            </Text>

            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              {getReportLabel(selectedReport?.type || "")}
            </Text>
          </View>

          {[
            ["Report Date", selectedReport?.date || "Not available"],
            ["Report Type", getReportLabel(selectedReport?.type || "")],
            ["Status", selectedReport?.status || "Not available"],
            ["Hours Worked", String(selectedReport?.hoursWorked || 0)],
            ["Report ID", selectedReport?._id || "Not available"],
          ].map(([label, value], index) => (
            <View
              key={index}
              className="flex-row justify-between py-3"
              style={{ borderBottomWidth: 1, borderColor: COLORS.border }}
            >
              <Text className="text-sm" style={{ color: COLORS.muted }}>
                {label}
              </Text>

              <Text
                className="text-sm font-semibold flex-1 text-right ml-4"
                style={{ color: COLORS.text }}
              >
                {value}
              </Text>
            </View>
          ))}

          <TouchableOpacity
            onPress={() => setShowReportModal(false)}
            className="rounded-xl py-4 items-center mt-5"
            style={{ backgroundColor: COLORS.navy }}
          >
            <Text className="text-white font-bold">Close Details</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  if (loading) {
    return (
      <SafeAreaView
        className="flex-1 items-center justify-center"
        style={{ backgroundColor: COLORS.background }}
      >
        <View
          className="p-5 rounded-2xl"
          style={{ backgroundColor: "#FFFFFF" }}
        >
          <ActivityIndicator size="large" color={COLORS.purple} />
        </View>

        <Text className="text-sm mt-4" style={{ color: COLORS.muted }}>
          Loading analytics data...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      className="flex-1"
      style={{ backgroundColor: COLORS.background }}
    >
      <View
        className="px-5 pt-4 pb-4"
        style={{
          backgroundColor: "#FFFFFF",
          borderBottomWidth: 1,
          borderColor: COLORS.border,
        }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-1">
            <Text
              className="text-2xl font-bold"
              style={{ color: COLORS.navy }}
            >
              Reports & Analytics
            </Text>

            <Text className="text-sm mt-1" style={{ color: COLORS.muted }}>
              Comprehensive HR insights
            </Text>
          </View>

          <TouchableOpacity
            onPress={handleRefresh}
            disabled={refreshing}
            className="p-3 rounded-xl mr-2"
            style={{ backgroundColor: COLORS.lavender }}
          >
            {refreshing ? (
              <ActivityIndicator size="small" color={COLORS.purple} />
            ) : (
              <RefreshCw size={19} color={COLORS.purple} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => handleExport("pdf")}
            disabled={exportLoading !== null}
            className="p-3 rounded-xl"
            style={{ backgroundColor: COLORS.navy }}
          >
            {exportLoading === "pdf" ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Download size={20} color="white" />
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingVertical: 3 }}
        >
          {[
            { key: "last_week", label: "Last Week" },
            { key: "last_month", label: "Last Month" },
            { key: "last_quarter", label: "Last Quarter" },
            { key: "custom", label: "Custom Range" },
          ].map((range) => (
            <TouchableOpacity
              key={range.key}
              onPress={() => setDateRange(range.key)}
              className="mr-2 px-4 py-2.5 rounded-full"
              style={{
                backgroundColor:
                  dateRange === range.key ? COLORS.navy : "#F1F2F7",
              }}
            >
              <Text
                className="text-xs font-semibold"
                style={{
                  color:
                    dateRange === range.key ? "#FFFFFF" : COLORS.muted,
                }}
              >
                {range.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {dateRange === "custom" && (
          <View className="mt-4">
            <Text className="text-xs font-semibold mb-2" style={{ color: COLORS.text }}>
              Custom Date Range
            </Text>

            <View className="flex-row">
              <View className="flex-1 mr-2">
                <Text className="text-xs mb-1" style={{ color: COLORS.muted }}>
                  Start Date
                </Text>

                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A0A7B5"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  className="rounded-xl px-3 py-3 text-sm"
                  style={{
                    backgroundColor: "#F4F5F9",
                    color: COLORS.text,
                  }}
                />
              </View>

              <View className="flex-1 ml-2">
                <Text className="text-xs mb-1" style={{ color: COLORS.muted }}>
                  End Date
                </Text>

                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#A0A7B5"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  className="rounded-xl px-3 py-3 text-sm"
                  style={{
                    backgroundColor: "#F4F5F9",
                    color: COLORS.text,
                  }}
                />
              </View>
            </View>

            {startDate && endDate && (
              <Text
                className="text-xs mt-2"
                style={{
                  color:
                    !isValidDate(startDate) ||
                    !isValidDate(endDate) ||
                    startDate > endDate
                      ? COLORS.red
                      : COLORS.green,
                }}
              >
                {!isValidDate(startDate) || !isValidDate(endDate)
                  ? "Enter valid dates (YYYY-MM-DD)."
                  : startDate > endDate
                    ? "Start date must be before end date."
                    : "Date range selected."}
              </Text>
            )}
          </View>
        )}
      </View>

      <ScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={COLORS.purple}
          />
        }
        contentContainerStyle={{
          paddingHorizontal: 18,
          paddingTop: 20,
          paddingBottom: 35,
        }}
      >
        <View className="flex-row items-center justify-between mb-4">
          <View>
            <Text className="text-lg font-bold" style={{ color: COLORS.text }}>
              Overview
            </Text>
            <Text className="text-xs mt-1" style={{ color: COLORS.muted }}>
              Your HR performance at a glance
            </Text>
          </View>

          <View
            className="px-3 py-2 rounded-lg"
            style={{ backgroundColor: COLORS.lavender }}
          >
            <Text className="text-xs font-bold" style={{ color: COLORS.navy }}>
              {dateRange.replace("_", " ").toUpperCase()}
            </Text>
          </View>
        </View>

        {keyMetrics ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mb-6"
          >
            {renderStatCard(
              "Avg Attendance",
              `${overviewAttendance.toFixed(1)}%`,
              <Users size={22} color="white" />,
              COLORS.blue,
              "Attendance performance"
            )}

            {renderStatCard(
              "Approved Leaves",
              String(keyMetrics.leaveRate ?? 0),
              <Clock size={22} color="white" />,
              COLORS.purple,
              "Leave metric from API"
            )}

            {renderStatCard(
              "Approved Expenses",
              formatCurrency(keyMetrics.avgExpense),
              <IndianRupee size={22} color="white" />,
              COLORS.navy,
              "Expense metric from API"
            )}

            {renderStatCard(
              "Total Tasks",
              String(keyMetrics.totalTasks ?? 0),
              <Target size={22} color="white" />,
              "#6253B8",
              "Task metric from API"
            )}
          </ScrollView>
        ) : (
          <View className="bg-white rounded-2xl p-4 mb-6">
            <Text className="text-sm" style={{ color: COLORS.muted }}>
              Key metrics are not available.
            </Text>
          </View>
        )}

        <SectionTitle
          title="Analytics Categories"
          subtitle="Select a category to explore detailed insights"
        />

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-5"
        >
          {[
            { key: "attendance", label: "Attendance", icon: Users },
            { key: "leave", label: "Leave", icon: CalendarDays },
            { key: "expense", label: "Expenses", icon: IndianRupee },
            { key: "tasks", label: "Tasks", icon: Target },
          ].map((type) => {
            const Icon = type.icon;
            const active = reportType === type.key;

            return (
              <TouchableOpacity
                key={type.key}
                onPress={() => setReportType(type.key)}
                activeOpacity={0.75}
                className="mr-2 flex-row items-center px-4 py-3 rounded-xl"
                style={{
                  backgroundColor: active ? COLORS.navy : "#FFFFFF",
                  borderWidth: active ? 0 : 1,
                  borderColor: COLORS.border,
                }}
              >
                <Icon
                  size={17}
                  color={active ? "#FFFFFF" : COLORS.muted}
                />

                <Text
                  className="text-sm font-semibold ml-2"
                  style={{
                    color: active ? "#FFFFFF" : COLORS.text,
                  }}
                >
                  {type.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View className="mb-5">
          {reportType === "attendance" && renderAttendanceChart()}
          {reportType === "leave" && renderLeaveChart()}
          {reportType === "expense" && renderExpenseChart()}
          {reportType === "tasks" && renderTaskChart()}
        </View>

        <View className="mb-6">{renderInsights()}</View>

        <View className="mb-6">
          {renderRecentReports()}
        </View>

        <SectionTitle
          title="Export Reports"
          subtitle="Choose your preferred report format"
        />

        {renderExportSection()}

        <View
          className="flex-row items-start p-4 rounded-xl mt-5"
          style={{ backgroundColor: COLORS.lavender }}
        >
          <Info size={17} color={COLORS.navy} />

          <Text
            className="text-xs leading-5 flex-1 ml-2"
            style={{ color: COLORS.navy }}
          >
            Analytics and insights are calculated from the available data .
          </Text>
        </View>
      </ScrollView>

      {renderReportDetailsModal()}
    </SafeAreaView>
  );
}