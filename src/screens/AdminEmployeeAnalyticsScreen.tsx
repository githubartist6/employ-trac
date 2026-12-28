import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  TextInput,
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
} from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

const API_BASE_URL = "https://employ-trac.onrender.com";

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
      result += chars[(bytes[i] & 3) << 4] + "==";
    }
  }

  return result;
};

export default function ReportsAnalytics() {
  const [dateRange, setDateRange] = useState("last_week");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [reportType, setReportType] = useState("attendance");
  const [loading, setLoading] = useState(true);
  const [exportLoading, setExportLoading] = useState<string | null>(null);

  const [attendanceData, setAttendanceData] = useState<any>(emptyAttendance);
  const [leaveData, setLeaveData] = useState<any>(emptyLeave);
  const [expenseData, setExpenseData] = useState<any>(emptyExpense);
  const [taskData, setTaskData] = useState<any>(emptyTasks);
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [keyMetrics, setKeyMetrics] = useState<any>(null);

  const getDateParams = () => {
    if (dateRange === "custom") {
      return `range=custom&startDate=${encodeURIComponent(
        startDate
      )}&endDate=${encodeURIComponent(endDate)}`;
    }

    return `range=${dateRange}`;
  };

  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);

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

  const handleExport = async (format: string) => {
    try {
      console.log("1. Export started:", format, reportType, dateRange);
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

      console.log("2. API response OK, status:", response.status);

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
      console.log("3. Buffer size:", arrayBuffer.byteLength);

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
      console.log("4. Cache file saved:", fileUri);

      const saveToDevice = async () => {
        try {
          if (Platform.OS === "android") {
            console.log("5. Opening folder picker...");
            const permission =
              await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync();
            console.log("6. Permission:", permission.granted);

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
            console.log("7. Created destination URI:", destinationUri);

            await FileSystem.writeAsStringAsync(destinationUri, base64, {
              encoding: "base64",
            });
            console.log("8. Saved to device!");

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
          console.log("5. Opening Share sheet...");
          const available = await Sharing.isAvailableAsync();
          if (available) {
            await Sharing.shareAsync(fileUri, {
              mimeType,
              dialogTitle: "Share Report",
            });
            console.log("6. Share sheet completed");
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

  const renderStatCard = (
    title: string,
    value: string,
    icon: React.ReactNode,
    color: string
  ) => (
    <View
      className={`${color} rounded-2xl p-4 shadow-sm flex-1 min-w-[155px]`}
    >
      <View className="mb-3">{icon}</View>
      <Text className="text-white text-2xl font-bold mb-1">{value}</Text>
      <Text className="text-white/80 text-sm">{title}</Text>
    </View>
  );

  const renderAttendanceChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-5">
        Attendance Trends
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View
          className="flex-row items-end pt-7 pb-2"
          style={{ minHeight: 205 }}
        >
          {attendanceData.trends?.map((item: any, index: number) => {
            const value = Math.min(100, Math.max(0, Number(item.value) || 0));

            return (
              <View
                key={item.date || index}
                className="items-center justify-end mx-2"
                style={{ width: 38 }}
              >
                <Text className="text-xs font-semibold text-blue-600 mb-2">
                  {value}%
                </Text>

                <View
                  className="bg-blue-500 rounded-t-lg w-7"
                  style={{ height: Math.max(2, (value / 100) * 125) }}
                />

                <Text className="text-xs text-gray-500 mt-2">{item.day}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View className="border-t border-gray-200 pt-3 mt-3">
        <Text className="text-sm text-gray-600">
          Peak: {attendanceData.peak?.day} ({attendanceData.peak?.value}%)
          {"  "}• Lowest: {attendanceData.low?.day} (
          {attendanceData.low?.value}%)
        </Text>
      </View>
    </View>
  );

  const renderLeaveChart = () => {
    const maxValue = Math.max(
      1,
      ...(leaveData.data || []).map((item: any) => Number(item.value) || 0)
    );

    return (
      <View className="bg-white rounded-2xl p-5 shadow-sm">
        <Text className="text-lg font-bold text-gray-800 mb-4">
          Leave Utilization
        </Text>

        {leaveData.data?.map((item: any, index: number) => (
          <View key={index} className="mb-4">
            <View className="flex-row justify-between mb-1">
              <Text className="text-sm font-medium text-gray-700">
                {item.month}
              </Text>
              <Text className="text-sm font-bold text-gray-800">
                {item.value} days
              </Text>
            </View>

            <View className="bg-gray-200 rounded-full h-2">
              <View
                className="bg-green-500 rounded-full h-2"
                style={{
                  width: `${Math.min(100, (item.value / maxValue) * 100)}%`,
                }}
              />
            </View>
          </View>
        ))}

        <View className="border-t border-gray-200 pt-3 mt-2">
          <Text className="text-sm text-gray-600">
            Highest: {leaveData.highest?.month} ({leaveData.highest?.value}{" "}
            days) • Average: {leaveData.average} days/month
          </Text>
        </View>
      </View>
    );
  };

  const renderExpenseChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-4">
        Expense Distribution
      </Text>

      <View className="items-center mb-6">
        <View className="w-48 h-48 rounded-full bg-gray-100 items-center justify-center">
          <Text className="text-3xl font-bold text-gray-800">
            ₹{expenseData.totalAmount || 0}
          </Text>
          <Text className="text-sm text-gray-500">Total Expenses</Text>
        </View>
      </View>

      {expenseData.expenseData?.length ? (
        expenseData.expenseData.map((item: any, index: number) => (
          <View key={index} className="mb-4">
            <View className="flex-row justify-between items-center mb-2">
              <View className="flex-row items-center flex-1">
                <View className={`w-3 h-3 rounded-full ${item.color} mr-3`} />
                <Text className="text-sm font-medium text-gray-700">
                  {item.category}
                </Text>
              </View>

              <Text className="text-sm font-bold text-gray-800">
                ₹{item.amount} ({item.percentage}%)
              </Text>
            </View>

            <View className="bg-gray-200 rounded-full h-2 ml-6">
              <View
                className={`${item.color} rounded-full h-2`}
                style={{
                  width: `${Math.min(100, Math.max(0, item.percentage))}%`,
                }}
              />
            </View>
          </View>
        ))
      ) : (
        <Text className="text-gray-500 text-center">
          No approved expenses in this period.
        </Text>
      )}
    </View>
  );

  const renderTaskChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-4">Task Metrics</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View
          className="flex-row items-end pt-7 pb-2"
          style={{ minHeight: 205 }}
        >
          {taskData.data?.map((item: any, index: number) => {
            const value = Math.min(100, Math.max(0, Number(item.value) || 0));

            return (
              <View
                key={index}
                className="items-center justify-end mx-2"
                style={{ width: 55 }}
              >
                <Text className="text-xs font-semibold text-purple-600 mb-2">
                  {value}%
                </Text>

                <View
                  className="bg-purple-500 rounded-t-lg w-9"
                  style={{ height: Math.max(2, (value / 100) * 125) }}
                />

                <Text className="text-xs text-gray-500 mt-2">{item.month}</Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      <View className="border-t border-gray-200 pt-3 mt-3">
        <Text className="text-sm text-gray-600">
          Best: {taskData.best?.month} ({taskData.best?.value}%) • Average:{" "}
          {taskData.average}%
        </Text>
      </View>

      <Text className="text-xs text-gray-400 mt-3">
        Completion is based on the current status of tasks created in each
        month.
      </Text>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-gray-50 items-center justify-center">
        <ActivityIndicator size="large" color="#3B82F6" />
        <Text className="text-gray-600 mt-4">Loading analytics data...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="bg-white px-5 py-4 border-b border-gray-200">
        <View className="flex-row items-center justify-between mb-3">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-gray-800">
              Reports & Analytics
            </Text>
            <Text className="text-sm text-gray-500">
              Comprehensive HR insights
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => handleExport("pdf")}
            disabled={exportLoading !== null}
            className="bg-blue-500 p-2.5 rounded-full"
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
          contentContainerStyle={{ paddingVertical: 4 }}
        >
          {["last_week", "last_month", "last_quarter", "custom"].map(
            (range) => (
              <TouchableOpacity
                key={range}
                onPress={() => setDateRange(range)}
                className={`mr-2 px-4 py-2 rounded-full ${
                  dateRange === range ? "bg-blue-500" : "bg-gray-100"
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    dateRange === range ? "text-white" : "text-gray-700"
                  }`}
                >
                  {range === "last_week"
                    ? "Last Week"
                    : range === "last_month"
                      ? "Last Month"
                      : range === "last_quarter"
                        ? "Last Quarter"
                        : "Custom Range"}
                </Text>
              </TouchableOpacity>
            )
          )}
        </ScrollView>

        {dateRange === "custom" && (
          <View className="mt-3">
            <Text className="text-sm text-gray-600 mb-2">
              Enter dates in YYYY-MM-DD format
            </Text>

            <View className="flex-row">
              <View className="flex-1 mr-2">
                <Text className="text-xs text-gray-500 mb-1">Start Date</Text>
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="2026-12-01"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  className="bg-gray-100 rounded-xl px-3 py-3 text-gray-800"
                />
              </View>

              <View className="flex-1 ml-2">
                <Text className="text-xs text-gray-500 mb-1">End Date</Text>
                <TextInput
                  value={endDate}
                  onChangeText={setEndDate}
                  placeholder="2026-12-26"
                  keyboardType="numbers-and-punctuation"
                  maxLength={10}
                  className="bg-gray-100 rounded-xl px-3 py-3 text-gray-800"
                />
              </View>
            </View>

            {startDate && endDate && (
              <Text
                className={`text-xs mt-2 ${
                  !isValidDate(startDate) ||
                  !isValidDate(endDate) ||
                  startDate > endDate
                    ? "text-red-500"
                    : "text-green-600"
                }`}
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
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingVertical: 20,
        }}
        showsVerticalScrollIndicator={false}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-6"
          contentContainerStyle={{ gap: 8 }}
        >
          {[
            { key: "attendance", label: "Attendance" },
            { key: "leave", label: "Leave" },
            { key: "expense", label: "Expenses" },
            { key: "tasks", label: "Tasks" },
          ].map((type) => (
            <TouchableOpacity
              key={type.key}
              onPress={() => setReportType(type.key)}
              className={`mr-2 px-5 py-2.5 rounded-full ${
                reportType === type.key ? "bg-blue-500" : "bg-white"
              } shadow-sm`}
            >
              <Text
                className={`text-sm font-semibold ${
                  reportType === type.key ? "text-white" : "text-gray-700"
                }`}
              >
                {type.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {keyMetrics && (
          <>
            <Text className="text-lg font-bold text-gray-800 mb-4">
              Key Metrics
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="mb-6"
              contentContainerStyle={{ gap: 12 }}
            >
              {renderStatCard(
                "Avg Attendance",
                keyMetrics.avgAttendance,
                <Users size={24} color="white" />,
                "bg-blue-500"
              )}

              {renderStatCard(
                "Approved Leave Requests",
                keyMetrics.leaveRate,
                <Clock size={24} color="white" />,
                "bg-green-500"
              )}

              {renderStatCard(
                "Approved Expenses",
                keyMetrics.avgExpense,
                <IndianRupee size={24} color="white" />,
                "bg-purple-500"
              )}

              {renderStatCard(
                "Total Tasks",
                keyMetrics.totalTasks,
                <Target size={24} color="white" />,
                "bg-orange-500"
              )}
            </ScrollView>
          </>
        )}

        <View className="mb-6">
          {reportType === "attendance" && renderAttendanceChart()}
          {reportType === "leave" && renderLeaveChart()}
          {reportType === "expense" && renderExpenseChart()}
          {reportType === "tasks" && renderTaskChart()}
        </View>

        <View className="bg-white rounded-2xl p-5 shadow-sm mb-6">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Key Insights
          </Text>

          {reportType === "attendance" && (
            <>
              <Text className="text-sm text-gray-600 mb-3">
                Highest attendance was on {attendanceData.peak?.day} at{" "}
                {attendanceData.peak?.value}%. Lowest attendance was on{" "}
                {attendanceData.low?.day} at {attendanceData.low?.value}%.
              </Text>

              <Text className="text-sm text-blue-700 bg-blue-50 p-3 rounded-lg">
                Attendance is calculated using all employees and all 7 days of
                the week. Duplicate entries are counted only once per employee
                per day.
              </Text>
            </>
          )}

          {reportType === "leave" && (
            <Text className="text-sm text-gray-600">
              {leaveData.highest?.month} has the highest approved leave
              utilization with {leaveData.highest?.value} leave days.
            </Text>
          )}

          {reportType === "expense" && (
            <Text className="text-sm text-gray-600">
              {expenseData.expenseData?.length
                ? `Top expense category: ${expenseData.expenseData[0].category}.`
                : "No approved expenses found for this date range."}
            </Text>
          )}

          {reportType === "tasks" && (
            <Text className="text-sm text-gray-600">
              {taskData.best?.month} has the highest current task completion
              percentage at {taskData.best?.value}%.
            </Text>
          )}
        </View>

        <Text className="text-lg font-bold text-gray-800 mb-4">
          Recent Reports
        </Text>

        <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
          {recentReports.length > 0 ? (
            recentReports.map((report, index) => (
              <TouchableOpacity
                key={report._id || index}
                onPress={() =>
                  Alert.alert(
                    report.title,
                    `Report Type: ${report.type}\nDate: ${report.date}\nStatus: ${report.status}\nHours: ${report.hoursWorked || 0}`
                  )
                }
                className={`flex-row items-center justify-between py-3 ${
                  index !== recentReports.length - 1
                    ? "border-b border-gray-100"
                    : ""
                }`}
              >
                <View className="flex-row items-center flex-1">
                  <View className="bg-blue-50 p-2 rounded-lg mr-3">
                    <FileText size={20} color="#3B82F6" />
                  </View>

                  <View className="flex-1">
                    <Text className="text-sm font-semibold text-gray-800">
                      {report.title}
                    </Text>

                    <Text className="text-xs text-gray-500">
                      {report.date} • {report.type}
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center">
                  <View className="bg-green-100 px-2 py-1 rounded mr-2">
                    <Text className="text-xs font-medium text-green-700">
                      {report.status}
                    </Text>
                  </View>

                  <ChevronRight size={16} color="#9CA3AF" />
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View className="py-8 items-center">
              <FileText size={48} color="#D1D5DB" />
              <Text className="text-gray-500 mt-4 text-center">
                No recent reports available for this date range.
              </Text>
            </View>
          )}
        </View>

        <Text className="text-lg font-bold text-gray-800 mb-4">
          Export Report
        </Text>

        <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
          <View className="flex-row mb-3">
            {["pdf", "excel", "csv"].map((format) => (
              <TouchableOpacity
                key={format}
                onPress={() => handleExport(format)}
                disabled={exportLoading !== null}
                className={`flex-1 p-4 rounded-xl mx-1 items-center ${
                  format === "pdf"
                    ? "bg-blue-50"
                    : format === "excel"
                      ? "bg-green-50"
                      : "bg-purple-50"
                } ${exportLoading === format ? "opacity-50" : ""}`}
              >
                {exportLoading === format ? (
                  <ActivityIndicator
                    size="small"
                    color={
                      format === "pdf"
                        ? "#3B82F6"
                        : format === "excel"
                          ? "#10B981"
                          : "#8B5CF6"
                    }
                  />
                ) : (
                  <Download
                    size={24}
                    color={
                      format === "pdf"
                        ? "#3B82F6"
                        : format === "excel"
                          ? "#10B981"
                          : "#8B5CF6"
                    }
                  />
                )}

                <Text
                  className={`text-sm font-semibold mt-2 ${
                    format === "pdf"
                      ? "text-blue-600"
                      : format === "excel"
                        ? "text-green-600"
                        : "text-purple-600"
                  }`}
                >
                  {format === "excel" ? "Excel" : format.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text className="text-xs text-gray-500 text-center">
            Exporting: {reportType.toUpperCase()} •{" "}
            {dateRange.replace("_", " ").toUpperCase()}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}