import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Download,
  Calendar,
  Users,
  Clock,
  Target,
  FileText,
  ChevronRight,
  IndianRupee,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";

export default function ReportsAnalytics() {
  const navigation = useNavigation();
  const [dateRange, setDateRange] = useState("last_month");
  const [reportType, setReportType] = useState("attendance");
  const [loading, setLoading] = useState(true);
  const [attendanceData, setAttendanceData] = useState<any>({
    trends: [],
    peak: { day: "N/A", value: 0 },
    low: { day: "N/A", value: 0 },
  });
  const [leaveData, setLeaveData] = useState<any>({
    data: [],
    highest: { month: "N/A", value: 0 },
    average: 0,
  });
  const [expenseData, setExpenseData] = useState<any>({
    expenseData: [],
    totalAmount: 0,
  });
  const [taskData, setTaskData] = useState<any>({
    data: [],
    best: { month: "N/A", value: 0 },
    average: 0,
  });
  const [recentReports, setRecentReports] = useState<any[]>([]);
  const [keyMetrics, setKeyMetrics] = useState<any>(null);
  const [exportLoading, setExportLoading] = useState<string | null>(null);

  // API base URL
  const API_BASE_URL = "https://employ-trac.onrender.com";

  // Fetch all analytics data
  const fetchAnalyticsData = async () => {
    try {
      setLoading(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        console.error("No token found");
        return;
      }

      const headers = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      };

      // Fetch attendance trends
      const attendanceResponse = await fetch(
        `${API_BASE_URL}/analytics/attendance-trends`,
        {
          headers,
        }
      );
      if (attendanceResponse.ok) {
        const attendanceResult = await attendanceResponse.json();
        setAttendanceData(attendanceResult);
      }

      // Fetch leave utilization
      const leaveResponse = await fetch(
        `${API_BASE_URL}/analytics/leave-utilization`,
        {
          headers,
        }
      );
      if (leaveResponse.ok) {
        const leaveResult = await leaveResponse.json();
        setLeaveData(leaveResult);
      }

      // Fetch expense distribution
      const expenseResponse = await fetch(
        `${API_BASE_URL}/analytics/expense-distribution`,
        {
          headers,
        }
      );
      if (expenseResponse.ok) {
        const expenseResult = await expenseResponse.json();
        setExpenseData(expenseResult);
      }

      // Fetch task metrics
      const taskResponse = await fetch(
        `${API_BASE_URL}/analytics/task-metrics`,
        {
          headers,
        }
      );
      if (taskResponse.ok) {
        const taskResult = await taskResponse.json();
        setTaskData(taskResult);
      }

      // Fetch key metrics
      const metricsResponse = await fetch(
        `${API_BASE_URL}/analytics/key-metrics`,
        {
          headers,
        }
      );
      if (metricsResponse.ok) {
        const metricsResult = await metricsResponse.json();
        setKeyMetrics(metricsResult);
      }

      // Fetch recent reports
      const reportsResponse = await fetch(
        `${API_BASE_URL}/analytics/recent-reports`,
        {
          headers,
        }
      );
      if (reportsResponse.ok) {
        const reportsResult = await reportsResponse.json();
        setRecentReports(reportsResult);
      }
    } catch (error) {
      console.error("Error fetching analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  // Export functions
  const handleExport = async (format: string) => {
    try {
      setExportLoading(format);
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        console.error("No token found");
        Alert.alert(
          "Error",
          "Authentication token not found. Please login again."
        );
        return;
      }

      // Call backend API to generate and download the report
      const exportResponse = await fetch(
        `${API_BASE_URL}/analytics/export-report`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            reportType: reportType,
            format: format,
          }),
        }
      );

      if (!exportResponse.ok) {
        let errorMessage = "Failed to generate report";
        try {
          const contentType = exportResponse.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const errorData = await exportResponse.json();
            errorMessage = errorData.message || errorMessage;
          } else {
            const textResponse = await exportResponse.text();
            errorMessage = textResponse || errorMessage;
          }
        } catch (parseError) {
          errorMessage = `Server error (${exportResponse.status}): ${exportResponse.statusText}`;
        }
        throw new Error(errorMessage);
      }

      // Get the file as blob/arraybuffer
      const blob = await exportResponse.blob();

      // Create filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const filename = `${reportType}_report_${timestamp}.${format}`;
      const fileUri = `${(FileSystem as any).documentDirectory}${filename}`;

      // Convert blob to base64 for FileSystem
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result?.toString().split(",")[1];
        if (base64) {
          // Write file to device
          await FileSystem.writeAsStringAsync(fileUri, base64, {
            encoding: "base64",
          });

          // Add report to recent reports
          const reportData = {
            title: `${
              reportType.charAt(0).toUpperCase() + reportType.slice(1)
            } Report (${format.toUpperCase()})`,
            type: reportType.charAt(0).toUpperCase() + reportType.slice(1),
          };

          const addReportResponse = await fetch(
            `${API_BASE_URL}/analytics/add-report`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(reportData),
            }
          );

          if (addReportResponse.ok) {
            // Refresh recent reports
            const reportsResponse = await fetch(
              `${API_BASE_URL}/analytics/recent-reports`,
              {
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
              }
            );
            if (reportsResponse.ok) {
              const reportsResult = await reportsResponse.json();
              setRecentReports(reportsResult);
            }
          }

          // Show success message and offer to view/share the file
          Alert.alert(
            "Export Successful",
            `Report saved to your device as ${filename}. Would you like to view or share it now?`,
            [
              {
                text: "View File",
                onPress: async () => {
                  try {
                    const isAvailable = await Sharing.isAvailableAsync();
                    if (isAvailable) {
                      await Sharing.shareAsync(fileUri, {
                        mimeType:
                          format === "pdf"
                            ? "application/pdf"
                            : format === "excel"
                              ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                              : "text/csv",
                        dialogTitle: `View ${format.toUpperCase()} Report`,
                      });
                    } else {
                      Alert.alert(
                        "Sharing not available",
                        "File saved to: " + fileUri
                      );
                    }
                  } catch (error) {
                    console.error("Error sharing file:", error);
                    Alert.alert("Error", "Could not open file viewer");
                  }
                },
              },
              {
                text: "Later",
                style: "cancel",
              },
            ]
          );

          console.log(
            `${format.toUpperCase()} export completed successfully. File saved to: ${fileUri}`
          );
        }
      };

      reader.onerror = () => {
        throw new Error("Failed to read file data");
      };

      reader.readAsDataURL(blob);
    } catch (error) {
      console.error(`Error exporting ${format}:`, error);
      Alert.alert(
        "Export Failed",
        error instanceof Error
          ? error.message
          : "An unexpected error occurred while exporting the report."
      );
    } finally {
      setExportLoading(null);
    }
  };

  const renderStatCard = (
    title: string,
    value: string,
    change: number,
    icon: React.ReactNode,
    color: string
  ) => {
    return (
      <View
        className={`${color} rounded-2xl p-4 shadow-sm flex-1 min-w-[160px]`}
      >
        <View className="mb-3">{icon}</View>
        <Text className="text-white text-2xl font-bold mb-1">{value}</Text>
        <Text className="text-white/80 text-sm mb-2">{title}</Text>
      </View>
    );
  };

  const renderBarChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-10">
        Attendance Trends
      </Text>
      <View className="flex-row items-end justify-between h-48 mb-3">
        {attendanceData.trends?.map((item: any, index: number) => (
          <View key={index} className="flex-1 items-center justify-end">
            <View className="mb-2">
              <Text className="text-xs font-semibold text-blue-600">
                {item.value}%
              </Text>
            </View>
            <View
              className="bg-blue-500 rounded-t-lg w-8"
              style={{ height: `${item.height}%` }}
            />
            <Text className="text-xs text-gray-500 mt-2">{item.day}</Text>
          </View>
        ))}
      </View>
      <View className="border-t border-gray-200 pt-3">
        <Text className="text-sm text-gray-600">
          Peak attendance: {attendanceData.peak?.day} (
          {attendanceData.peak?.value}%) • Lowest: {attendanceData.low?.day} (
          {attendanceData.low?.value}%)
        </Text>
      </View>
    </View>
  );

  const renderLeaveChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-4">
        Leave Utilization
      </Text>
      {leaveData.data?.map((item: any, index: number) => (
        <View key={index} className="mb-3">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-sm font-medium text-gray-700">
              {item.month}
            </Text>
            <Text className="text-sm font-bold text-gray-800">
              {item.value} leaves
            </Text>
          </View>
          <View className="bg-gray-200 rounded-full h-2">
            <View
              className="bg-green-500 rounded-full h-2"
              style={{ width: `${(item.value / 20) * 100}%` }}
            />
          </View>
        </View>
      ))}
      <View className="border-t border-gray-200 pt-3 mt-2">
        <Text className="text-sm text-gray-600">
          Highest: {leaveData.highest?.month} ({leaveData.highest?.value}{" "}
          leaves) • Average: {leaveData.average} leaves/month
        </Text>
      </View>
    </View>
  );

  const renderExpenseChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-4">
        Expense Distribution
      </Text>
      <View className="items-center mb-6">
        <View className="w-48 h-48 rounded-full bg-gray-100 items-center justify-center mb-4">
          <Text className="text-3xl font-bold text-gray-800">
            ₹{expenseData.totalAmount || 0}
          </Text>
          <Text className="text-sm text-gray-500">Total Expenses</Text>
        </View>
      </View>
      {expenseData.expenseData?.map((item: any, index: number) => (
        <View key={index} className="mb-4">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center flex-1">
              <View className={`w-3 h-3 rounded-full ${item.color} mr-3`} />
              <Text className="text-sm font-medium text-gray-700">
                {item.category}
              </Text>
            </View>
            <View className="flex-row items-center">
              <Text className="text-sm font-bold text-gray-800 mr-2">
                {item.amount}
              </Text>
              <Text className="text-xs text-gray-500">
                ({item.percentage}%)
              </Text>
            </View>
          </View>
          <View className="bg-gray-200 rounded-full h-2 ml-6">
            <View
              className={`${item.color} rounded-full h-2`}
              style={{ width: `${item.percentage}%` }}
            />
          </View>
        </View>
      ))}
    </View>
  );

  const renderTaskChart = () => (
    <View className="bg-white rounded-2xl p-5 shadow-sm">
      <Text className="text-lg font-bold text-gray-800 mb-4">Task Metrics</Text>
      <View className="flex-row items-end justify-between h-48 mb-3">
        {taskData.data?.map((item: any, index: number) => (
          <View key={index} className="flex-1 items-center justify-end mx-1">
            <View className="mb-2">
              <Text className="text-xs font-semibold text-purple-600">
                {item.value}%
              </Text>
            </View>
            <View
              className="bg-purple-500 rounded-t-lg w-full"
              style={{ height: `${item.value}%` }}
            />
            <Text className="text-xs text-gray-500 mt-2">{item.month}</Text>
          </View>
        ))}
      </View>
      <View className="border-t border-gray-200 pt-3">
        <Text className="text-sm text-gray-600">
          Best month: {taskData.best?.month} ({taskData.best?.value}%) •
          Average: {taskData.average}%
        </Text>
      </View>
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
      {/* Header */}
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
          <TouchableOpacity className="bg-blue-500 p-2.5 rounded-full">
            <Download size={20} color="white" />
          </TouchableOpacity>
        </View>

        {/* Date Range Selector */}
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
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Report Type Selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-6"
          contentContainerStyle={{ paddingVertical: 4 }}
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

        {/* Key Metrics */}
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
                keyMetrics.changes?.attendance || 0,
                <Users size={24} color="white" />,
                "bg-blue-500"
              )}
              {renderStatCard(
                "Leave Rate",
                keyMetrics.leaveRate,
                keyMetrics.changes?.leave || 0,
                <Clock size={24} color="white" />,
                "bg-green-500"
              )}
              {renderStatCard(
                "Avg Expense",
                keyMetrics.avgExpense,
                keyMetrics.changes?.expense || 0,
                <IndianRupee size={24} color="white" />,
                "bg-purple-500"
              )}
              {renderStatCard(
                "Total Tasks",
                keyMetrics.totalTasks,
                keyMetrics.changes?.totalTasks || 0,
                <Target size={24} color="white" />,
                "bg-orange-500"
              )}
            </ScrollView>
          </>
        )}

        {/* Charts */}
        <View className="mb-6">
          {reportType === "attendance" && renderBarChart()}
          {reportType === "leave" && renderLeaveChart()}
          {reportType === "expense" && renderExpenseChart()}
          {reportType === "tasks" && renderTaskChart()}
        </View>

        {/* Insights */}
        <View className="bg-white rounded-2xl p-5 shadow-sm mb-6">
          <Text className="text-lg font-bold text-gray-800 mb-3">
            Key Insights
          </Text>
          {reportType === "attendance" && (
            <>
              <View className="mb-4">
                <Text className="font-semibold text-gray-800 mb-1">
                  Peak Days
                </Text>
                <Text className="text-sm text-gray-600">
                  {attendanceData.peak?.day} shows highest attendance at{" "}
                  {attendanceData.peak?.value}%, while {attendanceData.low?.day}{" "}
                  shows lowest at {attendanceData.low?.value}%.
                </Text>
              </View>
              <View className="bg-blue-50 p-3 rounded-lg">
                <Text className="text-sm font-medium text-blue-800">
                  💡 Recommendation
                </Text>
                <Text className="text-sm text-blue-700 mt-1">
                  Schedule important meetings on {attendanceData.peak?.day} for
                  maximum participation.
                </Text>
              </View>
            </>
          )}
          {reportType === "leave" && (
            <>
              <View className="mb-4">
                <Text className="font-semibold text-gray-800 mb-1">
                  Seasonal Patterns
                </Text>
                <Text className="text-sm text-gray-600">
                  {leaveData.highest?.month} has highest leave requests (
                  {leaveData.highest?.value}), likely due to seasonal factors.
                </Text>
              </View>
              <View className="bg-green-50 p-3 rounded-lg">
                <Text className="text-sm font-medium text-green-800">
                  💡 Recommendation
                </Text>
                <Text className="text-sm text-green-700 mt-1">
                  Implement staggered leave approval during peak months.
                </Text>
              </View>
            </>
          )}
          {reportType === "expense" && (
            <>
              <View className="mb-4">
                <Text className="font-semibold text-gray-800 mb-1">
                  Distribution
                </Text>
                <Text className="text-sm text-gray-600">
                  {expenseData.expenseData?.[0]?.category} (
                  {expenseData.expenseData?.[0]?.percentage}%) and{" "}
                  {expenseData.expenseData?.[1]?.category} (
                  {expenseData.expenseData?.[1]?.percentage}%) are top expense
                  categories.
                </Text>
              </View>
              <View className="bg-purple-50 p-3 rounded-lg">
                <Text className="text-sm font-medium text-purple-800">
                  💡 Recommendation
                </Text>
                <Text className="text-sm text-purple-700 mt-1">
                  Review {expenseData.expenseData?.[0]?.category.toLowerCase()}{" "}
                  policies and consider bulk purchasing for{" "}
                  {expenseData.expenseData?.[1]?.category.toLowerCase()}.
                </Text>
              </View>
            </>
          )}
          {reportType === "tasks" && (
            <>
              <View className="mb-4">
                <Text className="font-semibold text-gray-800 mb-1">
                  Monthly Task Completion
                </Text>
                <Text className="text-sm text-gray-600">
                  {taskData.best?.month} shows peak task completion at{" "}
                  {taskData.best?.value}%,{" "}
                  {taskData.best?.value - taskData.average}% higher than
                  average.
                </Text>
              </View>
              <View className="bg-orange-50 p-3 rounded-lg">
                <Text className="text-sm font-medium text-orange-800">
                  💡 Recommendation
                </Text>
                <Text className="text-sm text-orange-700 mt-1">
                  Analyze {taskData.best?.month} initiatives and replicate
                  successful strategies.
                </Text>
              </View>
            </>
          )}
        </View>

        {/* Recent Reports */}
        <Text className="text-lg font-bold text-gray-800 mb-4">
          Recent Reports
        </Text>
        <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
          {recentReports.length > 0 ? (
            recentReports.map((report, index) => (
              <TouchableOpacity
                key={index}
                onPress={() => {
                  // Show report details in an alert
                  Alert.alert(
                    report.title,
                    `Report Type: ${report.type}\nDate: ${report.date}\nStatus: ${report.status}`,
                    [{ text: "OK" }]
                  );
                }}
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
                No recent reports available
              </Text>
              <Text className="text-gray-400 text-sm text-center mt-1">
                Export a report to see it here
              </Text>
            </View>
          )}
        </View>

        {/* Export Options */}
        <Text className="text-lg font-bold text-gray-800 mb-4">
          Export Report
        </Text>
        <View className="bg-white rounded-2xl p-4 shadow-sm mb-6">
          <View className="flex-row mb-3">
            <TouchableOpacity
              onPress={() => handleExport("pdf")}
              disabled={exportLoading !== null}
              className={`flex-1 bg-blue-50 p-4 rounded-xl mr-2 items-center ${
                exportLoading === "pdf" ? "opacity-50" : ""
              }`}
            >
              {exportLoading === "pdf" ? (
                <ActivityIndicator size="small" color="#3B82F6" />
              ) : (
                <Download size={24} color="#3B82F6" />
              )}
              <Text className="text-sm font-semibold text-blue-600 mt-2">
                PDF
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleExport("excel")}
              disabled={exportLoading !== null}
              className={`flex-1 bg-green-50 p-4 rounded-xl mx-1 items-center ${
                exportLoading === "excel" ? "opacity-50" : ""
              }`}
            >
              {exportLoading === "excel" ? (
                <ActivityIndicator size="small" color="#10B981" />
              ) : (
                <Download size={24} color="#10B981" />
              )}
              <Text className="text-sm font-semibold text-green-600 mt-2">
                Excel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleExport("csv")}
              disabled={exportLoading !== null}
              className={`flex-1 bg-purple-50 p-4 rounded-xl ml-2 items-center ${
                exportLoading === "csv" ? "opacity-50" : ""
              }`}
            >
              {exportLoading === "csv" ? (
                <ActivityIndicator size="small" color="#8B5CF6" />
              ) : (
                <Download size={24} color="#8B5CF6" />
              )}
              <Text className="text-sm font-semibold text-purple-600 mt-2">
                CSV
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity className="bg-gray-50 p-4 rounded-xl flex-row items-center justify-center">
            <Calendar size={20} color="#6B7280" />
            <Text className="text-sm font-semibold text-gray-700 ml-2">
              Schedule Reports
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
