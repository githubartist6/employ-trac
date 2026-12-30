
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  StatusBar,
  Modal,
  Image,
} from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  LogIn,
  LogOut,
  RefreshCw,
  Download,
  FileText,
  FileSpreadsheet,
  X,
  User,
  BriefcaseBusiness,
} from "lucide-react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";
import * as XLSX from "xlsx";

const API_URL = "https://employ-trac.onrender.com";

type FilterType = "last_week" | "monthly" | "quarterly" | "custom";
type DatePickerType = "start" | "end" | null;

const decodeBase64 = (input: string) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=";

  let str = input.replace(/=+$/, "");
  let output = "";

  for (
    let bc = 0, bs = 0, buffer: number, idx = 0;
    (buffer = str.charCodeAt(idx++));
    ~buffer && ((bs = bc % 4 ? bs * 64 + buffer : buffer), bc++ % 4)
      ? (output += String.fromCharCode(255 & (bs >> ((-2 * bc) & 6))))
      : 0
  ) {
    buffer = chars.indexOf(String.fromCharCode(buffer));
  }

  return output;
};

const getRoleFromToken = (token: string) => {
  try {
    const base64Url = token.split(".")[1];
    if (!base64Url) return "";

    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(decodeBase64(base64));

    return String(
      payload.role ||
        payload.userRole ||
        payload.userType ||
        payload.type ||
        payload.user?.role ||
        ""
    ).toLowerCase();
  } catch (error) {
    console.log("Role decode error:", error);
    return "";
  }
};

const EmployeeAttendanceScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  // Admin selected employee ID.
  // Employee ke case mein ye undefined ho sakta hai.
  const employeeId = route.params?.employeeId;

  const [attendanceData, setAttendanceData] = useState<any[]>([]);
  const [employee, setEmployee] = useState<any>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const [filterType, setFilterType] = useState<FilterType>("monthly");

  const [customStartDate, setCustomStartDate] = useState(
    new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );

  const [customEndDate, setCustomEndDate] = useState(new Date());
  const [datePickerType, setDatePickerType] =
    useState<DatePickerType>(null);

  // Attendance and employee details fetch
  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Session Expired", "Please login again.");
        return;
      }

      const role = getRoleFromToken(token);
      const adminUser = role === "admin" || role === "superadmin";

      setIsAdmin(adminUser);

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      // Employee: own attendance
      // Admin: selected employee attendance, if employeeId is provided
      const attendanceUrl =
        adminUser && employeeId
          ? `${API_URL}/attendance/employee/${employeeId}`
          : `${API_URL}/attendance/my`;

      const employeeUrl =
        adminUser && employeeId
          ? `${API_URL}/employee/${employeeId}`
          : `${API_URL}/employee/profile`;

      const [attendanceResponse, employeeResponse] = await Promise.all([
        fetch(attendanceUrl, {
          method: "GET",
          headers,
        }),
        fetch(employeeUrl, {
          method: "GET",
          headers,
        }),
      ]);

      const attendanceResult = await attendanceResponse
        .json()
        .catch(() => null);

      const employeeResult = employeeResponse.ok
        ? await employeeResponse.json().catch(() => null)
        : null;

      if (!attendanceResponse.ok) {
        throw new Error(
          attendanceResult?.message ||
            "Unable to fetch attendance records."
        );
      }

      // Backend response support:
      // { success: true, data: [...] }
      // { data: [...] }
      // [...]
      const records = Array.isArray(attendanceResult)
        ? attendanceResult
        : Array.isArray(attendanceResult?.data)
        ? attendanceResult.data
        : [];

      const sortedRecords = [...records].sort((a: any, b: any) => {
        const dateA = new Date(
          a.date || a.createdAt || a.checkInTime || 0
        ).getTime();

        const dateB = new Date(
          b.date || b.createdAt || b.checkInTime || 0
        ).getTime();

        return dateB - dateA;
      });

      setAttendanceData(sortedRecords);

      if (employeeResult) {
        setEmployee(
          employeeResult.data ||
            employeeResult.employee ||
            employeeResult
        );
      } else {
        setEmployee(null);
      }
    } catch (error: any) {
      console.log("Attendance Error:", error);

      Alert.alert(
        "Error",
        error.message ||
          "Something went wrong while loading attendance."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchAttendance();
  };

  // Date helpers
  const getRecordDate = (item: any) =>
    item.date || item.createdAt || item.checkInTime;

  const startOfDay = (date: Date) => {
    const value = new Date(date);
    value.setHours(0, 0, 0, 0);
    return value;
  };

  const endOfDay = (date: Date) => {
    const value = new Date(date);
    value.setHours(23, 59, 59, 999);
    return value;
  };

  const formatDate = (date: any) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const getDay = (date: any) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleDateString("en-IN", {
      weekday: "long",
    });
  };

  const formatTime = (value: any) => {
    if (!value) return "--:--";

    const parsedDate = new Date(value);

    if (
      !isNaN(parsedDate.getTime()) &&
      String(value).includes("T")
    ) {
      return parsedDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }

    return String(value);
  };

  const formatHours = (item: any) => {
    const hours =
      item.totalHours ??
      item.workingHours ??
      item.hoursWorked;

    if (hours !== undefined && hours !== null && hours !== "") {
      if (typeof hours === "number") {
        const h = Math.floor(hours);
        const m = Math.round((hours - h) * 60);

        return `${h}h ${m}m`;
      }

      return String(hours);
    }

    return "N/A";
  };

  const getStatus = (item: any) => {
    const status = String(item.status || "Present")
      .toLowerCase()
      .replace(/[_-]/g, " ");

    if (status.includes("on leave") || status === "leave") {
      return {
        label: "On Leave",
        color: "#8B5CF6",
        bgClass: "bg-purple-50",
        borderClass: "border-purple-100",
      };
    }

    if (status.includes("absent")) {
      return {
        label: "Absent",
        color: "#EF4444",
        bgClass: "bg-red-50",
        borderClass: "border-red-100",
      };
    }

    if (status.includes("late")) {
      return {
        label: "Late",
        color: "#F59E0B",
        bgClass: "bg-amber-50",
        borderClass: "border-amber-100",
      };
    }

    return {
      label: "Present",
      color: "#10B981",
      bgClass: "bg-green-50",
      borderClass: "border-green-100",
    };
  };

  // Filtered attendance
  const filteredAttendance = useMemo(() => {
    const today = new Date();

    let startDate = startOfDay(today);
    let endDate = endOfDay(today);

    if (filterType === "last_week") {
      startDate = startOfDay(new Date());
      startDate.setDate(startDate.getDate() - 6);
    } else if (filterType === "monthly") {
      startDate = startOfDay(
        new Date(today.getFullYear(), today.getMonth(), 1)
      );
    } else if (filterType === "quarterly") {
      startDate = new Date(today);
      startDate.setMonth(startDate.getMonth() - 3);
      startDate = startOfDay(startDate);
    } else if (filterType === "custom") {
      startDate = startOfDay(customStartDate);
      endDate = endOfDay(customEndDate);
    }

    return attendanceData.filter((item) => {
      const date = new Date(getRecordDate(item));

      if (isNaN(date.getTime())) return false;

      return date >= startDate && date <= endDate;
    });
  }, [
    attendanceData,
    filterType,
    customStartDate,
    customEndDate,
  ]);

  const presentCount = filteredAttendance.filter(
    (item) => getStatus(item).label === "Present"
  ).length;

  const lateCount = filteredAttendance.filter(
    (item) => getStatus(item).label === "Late"
  ).length;

  const absentCount = filteredAttendance.filter(
    (item) => getStatus(item).label === "Absent"
  ).length;

  const leaveCount = filteredAttendance.filter(
    (item) => getStatus(item).label === "On Leave"
  ).length;

  const employeeName =
    employee?.name ||
    employee?.fullName ||
    employee?.employeeName ||
    "Employee";

  const employeePosition =
    employee?.position ||
    employee?.designation ||
    "Employee";

  const employeeDepartment =
    employee?.department ||
    employee?.departmentName ||
    "Department";

  const profilePicture =
    employee?.profilePicture || employee?.profilePic;

  const profileImageUri = profilePicture
    ? profilePicture.startsWith("http")
      ? profilePicture
      : `${API_URL}/${profilePicture.replace(/^\/+/, "")}`
    : null;

  // Share report
  const shareReportFile = (
    fileUri: string,
    mimeType: string,
    dialogTitle: string
  ) => {
    setShowExportModal(false);

    setTimeout(async () => {
      try {
        const available = await Sharing.isAvailableAsync();

        if (available) {
          await Sharing.shareAsync(fileUri, {
            mimeType,
            dialogTitle,
          });
        } else {
          Alert.alert(
            "Error",
            "Sharing is not available on this device."
          );
        }
      } catch (err: any) {
        Alert.alert(
          "Share Error",
          err.message || "Unable to share file."
        );
      }
    }, 300);
  };

  // CSV export - Admin only
  const exportToCSV = async () => {
    try {
      if (!isAdmin) {
        Alert.alert(
          "Access Denied",
          "Only Admin can export reports."
        );
        return;
      }

      if (filteredAttendance.length === 0) {
        Alert.alert(
          "No Records",
          "No attendance records available to export."
        );
        return;
      }

      const rows = [
        [
          "Employee Name",
          "Department",
          "Position",
          "Date",
          "Day",
          "Status",
          "Check In",
          "Check Out",
          "Total Working Hours",
        ],
        ...filteredAttendance.map((item) => [
          employeeName,
          employeeDepartment,
          employeePosition,
          formatDate(getRecordDate(item)),
          getDay(getRecordDate(item)),
          getStatus(item).label,
          formatTime(
            item.checkInTime || item.checkIn || item.clockIn
          ),
          formatTime(
            item.checkOutTime || item.checkOut || item.clockOut
          ),
          formatHours(item),
        ]),
      ];

      const csvContent = rows
        .map((row) =>
          row
            .map(
              (value) =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            )
            .join(",")
        )
        .join("\n");

      const fileName = `Attendance_Report_${Date.now()}.csv`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: "utf8",
      });

      shareReportFile(
        fileUri,
        "text/csv",
        "Attendance CSV Report"
      );
    } catch (error: any) {
      Alert.alert(
        "Export Failed",
        error.message || "Unable to export CSV."
      );
    }
  };

  // Excel export - Admin only
  const exportToExcel = async () => {
    try {
      if (!isAdmin) {
        Alert.alert(
          "Access Denied",
          "Only Admin can export reports."
        );
        return;
      }

      if (filteredAttendance.length === 0) {
        Alert.alert(
          "No Records",
          "No attendance records available to export."
        );
        return;
      }

      const rows = [
        [
          "Employee Name",
          "Department",
          "Position",
          "Date",
          "Day",
          "Status",
          "Check In",
          "Check Out",
          "Total Working Hours",
        ],
        ...filteredAttendance.map((item) => [
          employeeName,
          employeeDepartment,
          employeePosition,
          formatDate(getRecordDate(item)),
          getDay(getRecordDate(item)),
          getStatus(item).label,
          formatTime(
            item.checkInTime || item.checkIn || item.clockIn
          ),
          formatTime(
            item.checkOutTime || item.checkOut || item.clockOut
          ),
          formatHours(item),
        ]),
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(rows);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Attendance"
      );

      const excelBase64 = XLSX.write(workbook, {
        type: "base64",
        bookType: "xlsx",
      });

      const fileName = `Attendance_Report_${Date.now()}.xlsx`;
      const fileUri = `${FileSystem.cacheDirectory}${fileName}`;

      await FileSystem.writeAsStringAsync(fileUri, excelBase64, {
        encoding: "base64",
      });

      shareReportFile(
        fileUri,
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Attendance Excel Report"
      );
    } catch (error: any) {
      Alert.alert(
        "Export Failed",
        error.message || "Unable to export Excel."
      );
    }
  };

  // PDF export - Admin only
  const exportToPDF = async () => {
    try {
      if (!isAdmin) {
        Alert.alert(
          "Access Denied",
          "Only Admin can export reports."
        );
        return;
      }

      if (filteredAttendance.length === 0) {
        Alert.alert(
          "No Records",
          "No attendance records available to export."
        );
        return;
      }

      const tableRows = filteredAttendance
        .map(
          (item) => `
            <tr>
              <td>${formatDate(getRecordDate(item))}</td>
              <td>${getDay(getRecordDate(item))}</td>
              <td>${getStatus(item).label}</td>
              <td>${formatTime(item.checkInTime || item.checkIn || item.clockIn)}</td>
              <td>${formatTime(item.checkOutTime || item.checkOut || item.clockOut)}</td>
              <td>${formatHours(item)}</td>
            </tr>
          `
        )
        .join("");

      const html = `
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 20px;
                color: #1F2937;
              }
              h1 {
                color: #2196F3;
                font-size: 22px;
              }
              .details {
                margin-bottom: 20px;
                line-height: 1.7;
                font-size: 13px;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                font-size: 10px;
              }
              th {
                background: #2196F3;
                color: white;
                padding: 9px 5px;
                text-align: left;
              }
              td {
                border: 1px solid #E5E7EB;
                padding: 8px 5px;
              }
              tr:nth-child(even) {
                background: #F9FAFB;
              }
            </style>
          </head>
          <body>
            <h1>Attendance Report</h1>

            <div class="details">
              <strong>Employee:</strong> ${employeeName}<br/>
              <strong>Department:</strong> ${employeeDepartment}<br/>
              <strong>Position:</strong> ${employeePosition}<br/>
              <strong>Total Records:</strong> ${filteredAttendance.length}
            </div>

            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Day</th>
                  <th>Status</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Hours</th>
                </tr>
              </thead>
              <tbody>${tableRows}</tbody>
            </table>
          </body>
        </html>
      `;

      const pdf = await Print.printToFileAsync({ html });

      shareReportFile(
        pdf.uri,
        "application/pdf",
        "Attendance PDF Report"
      );
    } catch (error: any) {
      Alert.alert(
        "Export Failed",
        error.message || "Unable to export PDF."
      );
    }
  };

  const onDateChange = (
    _event: any,
    selectedDate?: Date
  ) => {
    if (selectedDate && datePickerType === "start") {
      setCustomStartDate(selectedDate);

      if (selectedDate > customEndDate) {
        setCustomEndDate(selectedDate);
      }
    }

    if (selectedDate && datePickerType === "end") {
      if (selectedDate < customStartDate) {
        Alert.alert(
          "Invalid Date",
          "End date cannot be earlier than start date."
        );
      } else {
        setCustomEndDate(selectedDate);
      }
    }

    setDatePickerType(null);
  };

  const filterButtons: {
    key: FilterType;
    label: string;
  }[] = [
    { key: "last_week", label: "Last Week" },
    { key: "monthly", label: "Monthly" },
    { key: "quarterly", label: "Quarterly" },
    { key: "custom", label: "Custom" },
  ];

  const renderAttendanceCard = (
    item: any,
    index: number
  ) => {
    const status = getStatus(item);

    const checkIn =
      item.checkInTime || item.checkIn || item.clockIn;

    const checkOut =
      item.checkOutTime || item.checkOut || item.clockOut;

    const date = getRecordDate(item);

    return (
      <View
        key={String(item._id || item.id || index)}
        className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100"
      >
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center">
            <View className="w-11 h-11 rounded-full bg-blue-50 items-center justify-center border border-blue-100">
              <CalendarDays size={20} color="#2196F3" />
            </View>

            <View className="ml-3">
              <Text className="font-semibold text-gray-900 text-base">
                {formatDate(date)}
              </Text>

              <Text className="text-gray-500 text-sm">
                {getDay(date)}
              </Text>
            </View>
          </View>

          <View
            className={`px-3 py-1.5 rounded-full border ${status.bgClass} ${status.borderClass}`}
          >
            <Text
              className="text-xs font-semibold"
              style={{ color: status.color }}
            >
              {status.label}
            </Text>
          </View>
        </View>

        <View className="flex-row justify-between mb-3 pt-3 border-t border-gray-100">
          <View className="flex-row items-center flex-1">
            <View className="w-9 h-9 rounded-xl bg-green-50 items-center justify-center mr-2.5 border border-green-100">
              <LogIn size={16} color="#10B981" />
            </View>

            <View>
              <Text className="text-gray-500 text-xs">
                Check In
              </Text>

              <Text className="text-gray-800 font-semibold text-sm">
                {formatTime(checkIn)}
              </Text>
            </View>
          </View>

          <View className="flex-row items-center flex-1">
            <View className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center mr-2.5 border border-red-100">
              <LogOut size={16} color="#EF4444" />
            </View>

            <View>
              <Text className="text-gray-500 text-xs">
                Check Out
              </Text>

              <Text className="text-gray-800 font-semibold text-sm">
                {formatTime(checkOut)}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row items-center bg-gray-50 rounded-xl px-3.5 py-2.5 border border-gray-100">
          <Clock size={16} color="#6B7280" />

          <Text className="text-gray-500 text-sm ml-2 flex-1">
            Total Working Hours
          </Text>

          <Text className="text-gray-900 font-semibold text-sm">
            {formatHours(item)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-gray-50">
      <StatusBar
        backgroundColor="#FFFFFF"
        barStyle="dark-content"
      />

      {/* Header */}
      <View className="bg-white pt-12 pb-4 px-4 shadow-sm">
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center flex-1">
            <TouchableOpacity
              onPress={() => navigation.goBack()}
              className="mr-3"
            >
              <ArrowLeft size={24} color="#2196F3" />
            </TouchableOpacity>

            <View>
              <Text className="text-2xl font-bold text-gray-800">
                Attendance
              </Text>

              <Text className="text-xs text-gray-500">
                Complete attendance history
              </Text>
            </View>
          </View>

          {isAdmin ? (
            <TouchableOpacity
              onPress={() => setShowExportModal(true)}
              className="bg-blue-50 border border-blue-100 p-2.5 rounded-full"
            >
              <Download size={20} color="#2196F3" />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              onPress={onRefresh}
              className="bg-blue-50 border border-blue-100 p-2.5 rounded-full"
            >
              <RefreshCw size={20} color="#2196F3" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-1"
        >
          <View className="flex-row">
            {filterButtons.map((filter) => (
              <TouchableOpacity
                key={filter.key}
                className={`mr-2 px-4 py-2 rounded-full ${
                  filterType === filter.key
                    ? "bg-blue-500"
                    : "bg-gray-200"
                }`}
                onPress={() => setFilterType(filter.key)}
              >
                <Text
                  className={
                    filterType === filter.key
                      ? "text-white font-medium"
                      : "text-gray-700"
                  }
                >
                  {filter.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </ScrollView>

        {/* Custom Date Range */}
        {filterType === "custom" && (
          <View className="flex-row mt-3 gap-2">
            <TouchableOpacity
              className="flex-1 flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5"
              onPress={() => setDatePickerType("start")}
            >
              <CalendarDays size={16} color="#2196F3" />

              <View className="ml-2">
                <Text className="text-[11px] text-gray-500">
                  Start Date
                </Text>

                <Text className="text-xs font-semibold text-gray-800">
                  {formatDate(customStartDate)}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              className="flex-1 flex-row items-center bg-gray-50 border border-gray-200 rounded-xl px-3 py-2.5"
              onPress={() => setDatePickerType("end")}
            >
              <CalendarDays size={16} color="#2196F3" />

              <View className="ml-2">
                <Text className="text-[11px] text-gray-500">
                  End Date
                </Text>

                <Text className="text-xs font-semibold text-gray-800">
                  {formatDate(customEndDate)}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {datePickerType && (
          <DateTimePicker
            value={
              datePickerType === "start"
                ? customStartDate
                : customEndDate
            }
            mode="date"
            display="default"
            maximumDate={new Date()}
            onChange={onDateChange}
          />
        )}
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#2196F3"]}
          />
        }
      >
        {/* Employee Profile Card */}
        <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100 flex-row items-center">
          {profileImageUri ? (
            <Image
              source={{ uri: profileImageUri }}
              className="w-14 h-14 rounded-full"
            />
          ) : (
            <View className="w-14 h-14 rounded-full bg-blue-50 border border-blue-100 items-center justify-center">
              <User size={26} color="#2196F3" />
            </View>
          )}

          <View className="ml-3.5 flex-1">
            <Text className="font-semibold text-gray-900 text-lg">
              {employeeName}
            </Text>

            <View className="flex-row items-center mt-1">
              <BriefcaseBusiness size={14} color="#6B7280" />

              <Text className="text-gray-500 text-sm ml-1.5">
                {employeePosition}
              </Text>
            </View>

            <View className="flex-row items-center mt-0.5">
              <User size={14} color="#6B7280" />

              <Text className="text-gray-500 text-sm ml-1.5">
                {employeeDepartment}
              </Text>
            </View>
          </View>
        </View>

        {/* Summary Card */}
        <View className="bg-white rounded-2xl p-5 mb-4 shadow-lg border border-gray-100">
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-base font-bold text-gray-800">
                Attendance Records
              </Text>

              <Text className="text-xs text-gray-500 mt-0.5">
                Records matching selected filter
              </Text>
            </View>

            <Text className="text-2xl font-bold text-blue-500">
              {filteredAttendance.length}
            </Text>
          </View>

          <View className="flex-row justify-between pt-3 border-t border-gray-100">
            <View className="items-center flex-1">
              <Text className="text-xl font-bold text-green-500">
                {presentCount}
              </Text>

              <Text className="text-xs text-gray-500 mt-1">
                Present
              </Text>
            </View>

            <View className="items-center flex-1">
              <Text className="text-xl font-bold text-amber-500">
                {lateCount}
              </Text>

              <Text className="text-xs text-gray-500 mt-1">
                Late
              </Text>
            </View>

            <View className="items-center flex-1">
              <Text className="text-xl font-bold text-red-500">
                {absentCount}
              </Text>

              <Text className="text-xs text-gray-500 mt-1">
                Absent
              </Text>
            </View>

            <View className="items-center flex-1">
              <Text className="text-xl font-bold text-purple-500">
                {leaveCount}
              </Text>

              <Text className="text-xs text-gray-500 mt-1">
                On Leave
              </Text>
            </View>
          </View>
        </View>

        {/* History List Header */}
        <View className="flex-row items-center justify-between mb-3 px-1">
          <Text className="text-lg font-bold text-gray-800">
            Attendance History
          </Text>

          <Text className="text-xs font-semibold text-blue-600">
            {filteredAttendance.length} records
          </Text>
        </View>

        {loading ? (
          <View className="flex-1 justify-center items-center py-10">
            <ActivityIndicator
              size="large"
              color="#2196F3"
            />

            <Text className="text-gray-500 mt-3">
              Loading attendance...
            </Text>
          </View>
        ) : filteredAttendance.length > 0 ? (
          filteredAttendance.map(renderAttendanceCard)
        ) : (
          <View className="bg-white rounded-2xl p-8 items-center border border-gray-100 shadow-sm">
            <CalendarDays size={44} color="#9CA3AF" />

            <Text className="text-gray-800 font-semibold text-base mt-3">
              No Attendance Found
            </Text>

            <Text className="text-gray-500 text-sm text-center mt-1">
              Attendance records are not available for this selected date range.
            </Text>
          </View>
        )}

        <View className="h-6" />
      </ScrollView>

      {/* Export Modal - Admin Only */}
      {isAdmin && (
        <Modal
          visible={showExportModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowExportModal(false)}
        >
          <View className="flex-1 bg-black/50 justify-end">
            <View className="bg-white rounded-t-3xl p-5 pb-8">
              <View className="flex-row items-center justify-between mb-4">
                <View>
                  <Text className="text-xl font-bold text-gray-800">
                    Download Report
                  </Text>

                  <Text className="text-xs text-gray-500 mt-0.5">
                    Export attendance records
                  </Text>
                </View>

                <TouchableOpacity
                  onPress={() => setShowExportModal(false)}
                  className="w-9 h-9 rounded-full bg-gray-100 items-center justify-center"
                >
                  <X size={20} color="#4B5563" />
                </TouchableOpacity>
              </View>

              <View className="bg-blue-50 border border-blue-100 p-3.5 rounded-2xl mb-4">
                <Text className="text-blue-700 text-xs font-semibold">
                  Employee: {employeeName}
                </Text>

                <Text className="text-blue-700 text-xs font-semibold mt-1">
                  Records: {filteredAttendance.length}
                </Text>
              </View>

              <TouchableOpacity
                className="flex-row items-center p-3.5 border border-gray-200 rounded-2xl mb-3"
                onPress={exportToCSV}
              >
                <View className="w-11 h-11 rounded-xl bg-green-50 border border-green-100 items-center justify-center">
                  <FileText size={22} color="#10B981" />
                </View>

                <View className="flex-1 ml-3">
                  <Text className="text-gray-800 font-semibold text-sm">
                    CSV Format
                  </Text>

                  <Text className="text-gray-500 text-xs mt-0.5">
                    Download comma-separated file
                  </Text>
                </View>

                <Download size={18} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-row items-center p-3.5 border border-gray-200 rounded-2xl mb-3"
                onPress={exportToExcel}
              >
                <View className="w-11 h-11 rounded-xl bg-green-50 border border-green-100 items-center justify-center">
                  <FileSpreadsheet size={22} color="#15803D" />
                </View>

                <View className="flex-1 ml-3">
                  <Text className="text-gray-800 font-semibold text-sm">
                    Excel Format
                  </Text>

                  <Text className="text-gray-500 text-xs mt-0.5">
                    Download XLSX spreadsheet
                  </Text>
                </View>

                <Download size={18} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity
                className="flex-row items-center p-3.5 border border-gray-200 rounded-2xl mb-3"
                onPress={exportToPDF}
              >
                <View className="w-11 h-11 rounded-xl bg-red-50 border border-red-100 items-center justify-center">
                  <FileText size={22} color="#EF4444" />
                </View>

                <View className="flex-1 ml-3">
                  <Text className="text-gray-800 font-semibold text-sm">
                    PDF Format
                  </Text>

                  <Text className="text-gray-500 text-xs mt-0.5">
                    Download printable PDF report
                  </Text>
                </View>

                <Download size={18} color="#6B7280" />
              </TouchableOpacity>

              <TouchableOpacity
                className="bg-gray-100 py-3.5 rounded-2xl items-center mt-2"
                onPress={() => setShowExportModal(false)}
              >
                <Text className="text-gray-700 font-semibold text-sm">
                  Cancel
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

export default EmployeeAttendanceScreen;
