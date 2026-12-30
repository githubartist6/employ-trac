import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  FlatList,
  Alert,
  Modal,
  ActivityIndicator,
  ScrollView,
  RefreshControl,
} from "react-native";

import {
  Search,
  User,
  Mail,
  Phone,
  Calendar,
  Building,
  Plus,
  MoreVertical,
  Download,
  X,
  Check,
  CheckCheck,
  Bell,
  Send,
  SlidersHorizontal,
  Trash2,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";

import { useNavigation, NavigationProp } from "@react-navigation/native";

import { RootStackParamList } from "../navigation/AppNavigator";
import AsyncStorage from "@react-native-async-storage/async-storage";
import AddEmployee from "../components/AddEmployee";

import * as XLSX from "xlsx";
import * as FileSystem from "expo-file-system/legacy";
import * as Sharing from "expo-sharing";
import * as Print from "expo-print";

interface Employee {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  position?: string;
  department?: string;
  address?: string;
  dateOfJoining?: string;
  profilePicture?: string;
  checkedInToday?: boolean;
}

type StatusFilter = "all" | "active" | "inactive";
type SortOption =
  | "name_asc"
  | "name_desc"
  | "newest"
  | "oldest"
  | "active_first";

const API = "https://employ-trac.onrender.com";

const COLORS = {
  primary: "#7B61FF",
  primaryDark: "#6B4BDB",
  lavender: "#EEF0FF",
  lavenderBorder: "#D8D0F7",
  surface: "#F5F3FF",
  secondary: "#3985E8",
  success: "#159B83",
  warning: "#E5A13A",
  error: "#E05252",
  neutral: "#858A9B",
  background: "#F5F3FF",
  card: "#FFFFFF",
  border: "#E5E0FF",
  text: "#263B80",
  secondaryText: "#6B7280",
};

const getTodayDateString = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const AVATAR_COLORS = [
  "#7B61FF",
  "#6B4BDB",
  "#3985E8",
  "#159B83",
  "#E5A13A",
  "#5B3BFF",
  "#263B80",
];

const getInitials = (name?: string) => {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getAvatarColor = (name?: string) => {
  const str = name || "";
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

const EmployeeAvatar = ({
  name,
  profilePicture,
}: {
  name?: string;
  profilePicture?: string;
}) => {
  const [imageError, setImageError] = useState(false);
  const hasValidImage = Boolean(profilePicture) && !imageError;

  if (hasValidImage) {
    return (
      <Image
        source={{ uri: `${API}/${profilePicture}` }}
        onError={() => setImageError(true)}
        className="w-14 h-14 rounded-full mr-3 border-2 border-[#EEF0FF]"
      />
    );
  }

  return (
    <View
      className="w-14 h-14 rounded-full mr-3 border-2 border-[#EEF0FF] items-center justify-center"
      style={{ backgroundColor: getAvatarColor(name) }}
    >
      <Text className="text-white font-bold text-lg">{getInitials(name)}</Text>
    </View>
  );
};

const EmployeeManagementScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("name_asc");

  // Modal temp states
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [tempStatusFilter, setTempStatusFilter] = useState<StatusFilter>("all");
  const [tempSortBy, setTempSortBy] = useState<SortOption>("name_asc");

  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [checkedInIds, setCheckedInIds] = useState<Set<string>>(new Set());
  const [checkedInNames, setCheckedInNames] = useState<Set<string>>(new Set());

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);
  const [deletingEmployee, setDeletingEmployee] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>(["All"]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");

  const [menuEmployee, setMenuEmployee] = useState<Employee | null>(null);

  const isEmployeeActive = (employee: Employee): boolean => {
    if (employee.checkedInToday) return true;
    if (checkedInIds.has(employee._id)) return true;
    if (
      employee.name &&
      checkedInNames.has(employee.name.trim().toLowerCase())
    ) {
      return true;
    }
    return false;
  };

  // Summary Counts
  const activeCount = useMemo(
    () => employees.filter((emp) => isEmployeeActive(emp)).length,
    [employees, checkedInIds, checkedInNames]
  );

  const inactiveCount = useMemo(
    () => Math.max(0, employees.length - activeCount),
    [employees.length, activeCount]
  );

  // Fetch Employees + Today's Check-in Attendance
  const fetchEmployees = async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        setError("Authentication token not found. Please login again.");
        return;
      }

      const [empRes, attRes] = await Promise.allSettled([
        fetch(`${API}/employee`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${API}/admin/recent-attendance`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (empRes.status !== "fulfilled" || !empRes.value.ok) {
        throw new Error(
          empRes.status === "fulfilled"
            ? `Status ${empRes.value.status}`
            : "Network error"
        );
      }

      const body = await empRes.value.json();

      // Build today's checked-in lookup safely
      const today = getTodayDateString();
      const ids = new Set<string>();
      const names = new Set<string>();

      if (attRes.status === "fulfilled" && attRes.value.ok) {
        try {
          const attBody = await attRes.value.json();
          const attList = Array.isArray(attBody?.data) ? attBody.data : [];

          attList.forEach((att: any) => {
            const attDate = String(att?.date || "").split("T")[0];
            const hasCheckedIn = Boolean(att?.checkInTime);
            const statusLower = String(att?.status || "").toLowerCase();

            if (attDate === today && hasCheckedIn && statusLower !== "absent") {
              const empId =
                typeof att?.employee === "string"
                  ? att.employee
                  : att?.employee?._id || att?.employeeId;
              const empName = att?.employee?.name || att?.employeeName;

              if (empId) ids.add(String(empId));
              if (empName) names.add(String(empName).trim().toLowerCase());
            }
          });
        } catch {
          // ignore attendance parse errors so employee list still loads
        }
      }

      setCheckedInIds(ids);
      setCheckedInNames(names);

      if (body?.success && Array.isArray(body.data)) {
        setEmployees(body.data);

        const uniqueDepartments = Array.from(
          new Set(
            body.data.map((emp: Employee) => emp.department).filter(Boolean)
          )
        ) as string[];

        setDepartments(["All", ...uniqueDepartments]);

        const existingIds = new Set(body.data.map((emp: Employee) => emp._id));
        setSelectedEmployees((prev) =>
          prev.filter((id) => existingIds.has(id))
        );
      } else {
        setError("Failed to fetch employees");
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch employees");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Filter + Sort Employees
  const filteredEmployees = useMemo(() => {
    const query = searchQuery.toLowerCase();

    const filtered = employees.filter((employee) => {
      const matchesSearch =
        employee.name?.toLowerCase().includes(query) ||
        employee.email?.toLowerCase().includes(query) ||
        employee.position?.toLowerCase().includes(query) ||
        employee.department?.toLowerCase().includes(query);

      const matchesDepartment =
        selectedDepartment === "All" ||
        employee.department === selectedDepartment;

      const active = isEmployeeActive(employee);
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && active) ||
        (statusFilter === "inactive" && !active);

      return matchesSearch && matchesDepartment && matchesStatus;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "name_asc") {
        return (a.name || "").localeCompare(b.name || "");
      }
      if (sortBy === "name_desc") {
        return (b.name || "").localeCompare(a.name || "");
      }
      if (sortBy === "newest") {
        const da = a.dateOfJoining ? new Date(a.dateOfJoining).getTime() : 0;
        const db = b.dateOfJoining ? new Date(b.dateOfJoining).getTime() : 0;
        return db - da;
      }
      if (sortBy === "oldest") {
        const da = a.dateOfJoining ? new Date(a.dateOfJoining).getTime() : 0;
        const db = b.dateOfJoining ? new Date(b.dateOfJoining).getTime() : 0;
        return da - db;
      }
      if (sortBy === "active_first") {
        return Number(isEmployeeActive(b)) - Number(isEmployeeActive(a));
      }
      return 0;
    });
  }, [
    employees,
    searchQuery,
    selectedDepartment,
    statusFilter,
    sortBy,
    checkedInIds,
    checkedInNames,
  ]);

  const hasActiveFilterOrSort =
    statusFilter !== "all" || sortBy !== "name_asc";

  const openFilterModal = () => {
    setTempStatusFilter(statusFilter);
    setTempSortBy(sortBy);
    setShowFilterModal(true);
  };

  const applyFilterModal = () => {
    setStatusFilter(tempStatusFilter);
    setSortBy(tempSortBy);
    setShowFilterModal(false);
  };

  const resetFilterModal = () => {
    setTempStatusFilter("all");
    setTempSortBy("name_asc");
    setStatusFilter("all");
    setSortBy("name_asc");
    setShowFilterModal(false);
  };

  // Selected Employee Data
  const selectedEmployeeData = employees.filter((employee) =>
    selectedEmployees.includes(employee._id)
  );

  // Select All / Clear All
  const allFilteredSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((emp) => selectedEmployees.includes(emp._id));

  const selectAllEmployees = () => {
    const filteredIds = filteredEmployees.map((emp) => emp._id);

    if (allFilteredSelected) {
      setSelectedEmployees((prev) =>
        prev.filter((id) => !filteredIds.includes(id))
      );
    } else {
      setSelectedEmployees((prev) =>
        Array.from(new Set([...prev, ...filteredIds]))
      );
    }
  };

  const clearSelection = () => {
    setSelectedEmployees([]);
  };

  const toggleEmployeeSelection = (employeeId: string) => {
    setSelectedEmployees((prev) =>
      prev.includes(employeeId)
        ? prev.filter((id) => id !== employeeId)
        : [...prev, employeeId]
    );
  };

  // Add Employee
  const handleAddEmployee = (newEmployee: Employee) => {
    setEmployees((prev) => [...prev, newEmployee]);

    if (
      newEmployee.department &&
      !departments.includes(newEmployee.department)
    ) {
      setDepartments((prev) => [...prev, newEmployee.department!]);
    }
  };

  // Employee Menu
  const openEmployeeMenu = (employee: Employee) => {
    setMenuEmployee(employee);
  };

  const closeEmployeeMenu = () => {
    if (deletingEmployee) return;
    setMenuEmployee(null);
  };

  const handleViewEmployee = () => {
    if (!menuEmployee) return;
    const employeeId = menuEmployee._id;
    closeEmployeeMenu();
    navigation.navigate("EmployeeDetails", { employeeId });
  };

  const handleEditEmployee = () => {
    if (!menuEmployee) return;
    const employeeId = menuEmployee._id;
    closeEmployeeMenu();
    navigation.navigate("EmployeeDetails", { employeeId });
  };

  const handleMenuSelection = () => {
    if (!menuEmployee) return;
    toggleEmployeeSelection(menuEmployee._id);
    closeEmployeeMenu();
  };

  // Delete Employee with Confirmation Alert
  const confirmDeleteEmployee = () => {
    if (!menuEmployee) return;
    const target = menuEmployee;

    Alert.alert(
      "Delete Employee",
      `Are you sure you want to delete ${target.name}? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => void deleteEmployee(target._id, target.name),
        },
      ]
    );
  };

  const deleteEmployee = async (employeeId: string, employeeName: string) => {
    try {
      setDeletingEmployee(true);
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert("Session Expired", "Please login again.");
        return;
      }

      const response = await fetch(`${API}/employee/${employeeId}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });

      const body = await response.json().catch(() => null);

      if (!response.ok || (body && body.success === false)) {
        throw new Error(
          body?.message || `Failed to delete employee (${response.status})`
        );
      }

      setEmployees((prev) => prev.filter((emp) => emp._id !== employeeId));
      setSelectedEmployees((prev) => prev.filter((id) => id !== employeeId));
      setMenuEmployee(null);

      Alert.alert(
        "Employee Deleted",
        `${employeeName} has been removed successfully.`
      );
    } catch (err: any) {
      Alert.alert(
        "Delete Failed",
        err?.message || "Unable to delete employee. Please try again."
      );
    } finally {
      setDeletingEmployee(false);
    }
  };

  // Open Notification Modal
  const handleSendNotification = () => {
    if (selectedEmployees.length === 0) {
      Alert.alert("Select Employees", "Please select employees first.");
      return;
    }

    setNotificationTitle("");
    setNotificationMessage("");
    setShowNotificationModal(true);
  };

  const closeNotificationModal = () => {
    if (sendingNotification) return;
    setShowNotificationModal(false);
    setNotificationTitle("");
    setNotificationMessage("");
  };

  // Send Bulk Notification
  const submitNotification = async () => {
    const title = notificationTitle.trim();
    const message = notificationMessage.trim();

    if (selectedEmployees.length === 0) {
      Alert.alert("No Employees", "Please select employees first.");
      return;
    }
    if (!title) {
      Alert.alert("Required", "Please enter notification title.");
      return;
    }
    if (!message) {
      Alert.alert("Required", "Please enter notification message.");
      return;
    }

    try {
      setSendingNotification(true);

      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Session Expired", "Please login again.");
        return;
      }

      const response = await fetch(`${API}/notifications/admin/send`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employeeIds: selectedEmployees,
          title,
          message,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to send notification.");
      }

      const sentCount = result.sentCount ?? selectedEmployees.length;

      setShowNotificationModal(false);
      setNotificationTitle("");
      setNotificationMessage("");
      clearSelection();

      Alert.alert(
        "Notification Sent",
        `Notification successfully sent to ${sentCount} employee(s).`
      );
    } catch (err: any) {
      console.log("Notification Error:", err);
      Alert.alert(
        "Send Failed",
        err.message || "Unable to send notification. Please try again."
      );
    } finally {
      setSendingNotification(false);
    }
  };

  // Escape HTML values for PDF
  const escapeHtml = (value?: string) => {
    return String(value || "-").replace(/[&<>"']/g, (char) => {
      const entities: Record<string, string> = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      };
      return entities[char];
    });
  };

  // Export Excel
  const exportToExcel = async () => {
    if (selectedEmployeeData.length === 0) {
      Alert.alert("No Employees", "Please select employees first.");
      return;
    }

    try {
      setExporting(true);

      const exportData = selectedEmployeeData.map((emp, index) => ({
        "S.No": index + 1,
        Name: emp.name || "",
        Status: isEmployeeActive(emp) ? "Active" : "Inactive",
        Email: emp.email || "",
        Phone: emp.phone || "",
        Department: emp.department || "",
        Designation: emp.position || "",
        "Date of Joining": emp.dateOfJoining
          ? new Date(emp.dateOfJoining).toLocaleDateString()
          : "",
        Address: emp.address || "",
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);

      worksheet["!cols"] = [
        { wch: 8 },
        { wch: 22 },
        { wch: 12 },
        { wch: 30 },
        { wch: 16 },
        { wch: 20 },
        { wch: 20 },
        { wch: 18 },
        { wch: 30 },
      ];

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Employees");

      const base64 = XLSX.write(workbook, {
        type: "base64",
        bookType: "xlsx",
      });

      const fileUri = `${FileSystem.cacheDirectory}Employee_List_${Date.now()}.xlsx`;

      await FileSystem.writeAsStringAsync(fileUri, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const sharingAvailable = await Sharing.isAvailableAsync();

      if (sharingAvailable) {
        await Sharing.shareAsync(fileUri, {
          mimeType:
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          dialogTitle: "Export Employee List",
          UTI: "com.microsoft.excel.xlsx",
        });
      } else {
        Alert.alert("Error", "Sharing is not available on this device.");
      }
    } catch (err) {
      console.log("Excel Export Error:", err);
      Alert.alert("Export Failed", "Unable to export Excel file.");
    } finally {
      setExporting(false);
    }
  };

  // Export PDF
  const exportToPDF = async () => {
    if (selectedEmployeeData.length === 0) {
      Alert.alert("No Employees", "Please select employees first.");
      return;
    }

    try {
      setExporting(true);

      const rows = selectedEmployeeData
        .map(
          (emp, index) => `
            <tr>
              <td>${index + 1}</td>
              <td>${escapeHtml(emp.name)}</td>
              <td>${isEmployeeActive(emp) ? "Active" : "Inactive"}</td>
              <td>${escapeHtml(emp.email)}</td>
              <td>${escapeHtml(emp.phone)}</td>
              <td>${escapeHtml(emp.department)}</td>
              <td>${escapeHtml(emp.position)}</td>
              <td>${escapeHtml(
                emp.dateOfJoining
                  ? new Date(emp.dateOfJoining).toLocaleDateString()
                  : "-"
              )}</td>
              <td>${escapeHtml(emp.address)}</td>
            </tr>
          `
        )
        .join("");

      const html = `
        <!DOCTYPE html>
        <html>
          <head>
            <meta name="viewport" content="width=device-width, initial-scale=1.0" />
            <style>
              body {
                font-family: Arial, sans-serif;
                padding: 20px;
                color: ${COLORS.text};
              }
              h2 {
                color: ${COLORS.primary};
                text-align: center;
                margin-bottom: 5px;
              }
              .subtitle {
                text-align: center;
                color: ${COLORS.secondaryText};
                margin-bottom: 20px;
              }
              table {
                width: 100%;
                border-collapse: collapse;
                font-size: 9px;
              }
              th {
                background: ${COLORS.primary};
                color: white;
                padding: 8px 5px;
                text-align: left;
              }
              td {
                border: 1px solid ${COLORS.border};
                padding: 7px 5px;
              }
              tr:nth-child(even) {
                background: ${COLORS.background};
              }
            </style>
          </head>
          <body>
            <h2>Employee List</h2>
            <div class="subtitle">
              Total Selected Employees: ${selectedEmployeeData.length}
            </div>
            <table>
              <thead>
                <tr>
                  <th>S.No</th>
                  <th>Name</th>
                  <th>Status</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Department</th>
                  <th>Designation</th>
                  <th>Joining Date</th>
                  <th>Address</th>
                </tr>
              </thead>
              <tbody>
                ${rows}
              </tbody>
            </table>
          </body>
        </html>
      `;

      const result = await Print.printToFileAsync({
        html,
        base64: false,
      });

      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(result.uri, {
          mimeType: "application/pdf",
          dialogTitle: "Export Employee PDF",
          UTI: "com.adobe.pdf",
        });
      } else {
        Alert.alert("Error", "Sharing is not available on this device.");
      }
    } catch (err) {
      console.log("PDF Export Error:", err);
      Alert.alert("Export Failed", "Unable to export PDF file.");
    } finally {
      setExporting(false);
    }
  };

  // Export Options
  const showExportOptions = () => {
    if (selectedEmployees.length === 0) {
      Alert.alert("No Employees", "Please select employees first.");
      return;
    }

    Alert.alert(
      "Export Employee List",
      `Export ${selectedEmployeeData.length} selected employees`,
      [
        { text: "Cancel", style: "cancel" },
        { text: "Excel (.xlsx)", onPress: exportToExcel },
        { text: "PDF (.pdf)", onPress: exportToPDF },
      ]
    );
  };

  // Employee Card
  const renderEmployeeCard = ({ item }: { item: Employee }) => {
    const isSelected = selectedEmployees.includes(item._id);
    const active = isEmployeeActive(item);

    return (
      <View
        className={`rounded-2xl p-4 mb-3.5 border shadow-sm ${
          isSelected
            ? "bg-[#EEF0FF] border-[#7B61FF]"
            : "bg-white border-[#E5E0FF]"
        }`}
      >
        <TouchableOpacity
          className="flex-row items-center"
          activeOpacity={0.85}
          onPress={() => {
            if (selectedEmployees.length > 0) {
              toggleEmployeeSelection(item._id);
            } else {
              navigation.navigate("EmployeeDetails", {
                employeeId: item._id,
              });
            }
          }}
          onLongPress={() => {
            Haptics.selectionAsync();
            toggleEmployeeSelection(item._id);
          }}
          delayLongPress={250}
        >
          <View className="relative">
            <EmployeeAvatar
              name={item.name}
              profilePicture={item.profilePicture}
            />

            {/* Status Dot on Avatar */}
            <View
              className={`absolute bottom-0 right-3 w-3.5 h-3.5 rounded-full border-2 border-white ${
                active ? "bg-emerald-500" : "bg-gray-400"
              }`}
            />

            {isSelected && (
              <View className="absolute -top-1 -left-1 w-5 h-5 rounded-full bg-[#6B4BDB] items-center justify-center border border-white">
                <Check size={12} color="#FFFFFF" strokeWidth={3} />
              </View>
            )}
          </View>

          <View className="flex-1">
            <View className="flex-row items-center flex-wrap">
              <Text className="font-bold text-base text-[#263B80] mr-2">
                {item.name}
              </Text>
              <View
                className={`px-2 py-0.5 rounded-full flex-row items-center border ${
                  active
                    ? "bg-emerald-50 border-emerald-200"
                    : "bg-[#F5F3FF] border-[#E5E0FF]"
                }`}
              >
                <View
                  className={`w-1.5 h-1.5 rounded-full mr-1 ${
                    active ? "bg-emerald-500" : "bg-gray-400"
                  }`}
                />
                <Text
                  className={`text-[10px] font-bold ${
                    active ? "text-emerald-700" : "text-gray-500"
                  }`}
                >
                  {active ? "Active" : "Inactive"}
                </Text>
              </View>
            </View>

            <Text className="text-[#6B4BDB] text-xs font-semibold mt-0.5">
              {item.position || "N/A"}
            </Text>

            <View className="flex-row mt-2 items-center">
              <Building size={13} color="#6B4BDB" />
              <Text className="text-xs ml-1.5 text-gray-600">
                {item.department || "N/A"}
              </Text>
            </View>

            {/* Non-clickable Email */}
            <View className="flex-row mt-1 items-center">
              <Mail size={13} color="#6B4BDB" />
              <Text
                className="text-xs ml-1.5 text-gray-600 flex-1"
                numberOfLines={1}
              >
                {item.email}
              </Text>
            </View>

            {/* Non-clickable Phone */}
            {item.phone ? (
              <View className="flex-row mt-1 items-center">
                <Phone size={13} color="#6B4BDB" />
                <Text className="text-xs ml-1.5 text-gray-600">
                  {item.phone}
                </Text>
              </View>
            ) : null}

            {item.dateOfJoining && (
              <View className="flex-row mt-1 items-center">
                <Calendar size={13} color="#6B4BDB" />
                <Text className="text-xs ml-1.5 text-gray-600">
                  {new Date(item.dateOfJoining).toLocaleDateString()}
                </Text>
              </View>
            )}
          </View>

          <View className="items-center ml-1">
            {isSelected && (
              <View className="rounded-full px-2 py-0.5 mb-2 bg-[#7B61FF]">
                <Text className="text-[10px] font-bold text-white">
                  Selected
                </Text>
              </View>
            )}

            <TouchableOpacity
              className="p-2 rounded-full bg-[#F5F3FF] border border-[#E5E0FF]"
              onPress={(event) => {
                event.stopPropagation();
                openEmployeeMenu(item);
              }}
            >
              <MoreVertical size={18} color="#6B4BDB" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-[#F5F3FF]">
      {/* Purple & Lavender Header */}
      <View className="pt-12 pb-5 px-4 bg-[#7B61FF] rounded-b-3xl shadow-md">
        <View className="flex-row justify-between items-center mb-4 mt-1">
          <View className="flex-1">
            <Text className="text-2xl font-bold text-white">
              Employee Management
            </Text>
            <Text className="text-xs mt-1 text-[#EEF0FF]">
              Manage your team, roles & attendance status
            </Text>
          </View>

          <TouchableOpacity
            className="flex-row items-center px-3.5 py-2.5 rounded-xl bg-white ml-2 shadow-sm"
            onPress={() => setShowAddModal(true)}
            activeOpacity={0.85}
          >
            <Plus size={18} color={COLORS.primaryDark} strokeWidth={2.8} />
            <Text className="text-[#6B4BDB] font-bold ml-1 text-sm">
              Add Emp
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View className="flex-row items-center rounded-xl px-3.5 py-3 mb-3.5 bg-white">
          <Search size={18} color="#7B61FF" />

          <TextInput
            className="flex-1 ml-2.5 text-gray-800 text-sm"
            placeholder="Search employees..."
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            onFocus={() => Haptics.selectionAsync()}
          />

          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                setSearchQuery("");
              }}
              className="p-0.5 rounded-full bg-[#EEF0FF]"
            >
              <X size={16} color="#6B4BDB" />
            </TouchableOpacity>
          )}
        </View>

        {/* Summary Count Pills (Lavender Card) */}
        <View className="flex-row mb-3.5 bg-[#EEF0FF] rounded-2xl p-2 border border-[#D8D0F7]">
          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setStatusFilter("all");
            }}
            className={`flex-1 flex-row items-center justify-center py-2 px-2 rounded-xl mr-1.5 border ${
              statusFilter === "all"
                ? "bg-white border-[#7B61FF]"
                : "bg-transparent border-transparent"
            }`}
          >
            <Text className="text-[11px] font-semibold text-[#263B80] mr-1">
              Total
            </Text>
            <Text className="text-xs font-bold text-[#6B4BDB]">
              {employees.length}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setStatusFilter("active");
            }}
            className={`flex-1 flex-row items-center justify-center py-2 px-2 rounded-xl mr-1.5 border ${
              statusFilter === "active"
                ? "bg-white border-emerald-400"
                : "bg-transparent border-transparent"
            }`}
          >
            <View className="w-2 h-2 rounded-full bg-emerald-500 mr-1.5" />
            <Text className="text-[11px] font-semibold text-[#263B80] mr-1">
              Active
            </Text>
            <Text className="text-xs font-bold text-emerald-700">
              {activeCount}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              Haptics.selectionAsync();
              setStatusFilter("inactive");
            }}
            className={`flex-1 flex-row items-center justify-center py-2 px-2 rounded-xl border ${
              statusFilter === "inactive"
                ? "bg-white border-[#D8D0F7]"
                : "bg-transparent border-transparent"
            }`}
          >
            <View className="w-2 h-2 rounded-full bg-gray-400 mr-1.5" />
            <Text className="text-[11px] font-semibold text-[#263B80] mr-1">
              Inactive
            </Text>
            <Text className="text-xs font-bold text-gray-600">
              {inactiveCount}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Department Filter */}
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={departments}
          keyExtractor={(item) => item}
          renderItem={({ item }) => {
            const isActive = selectedDepartment === item;

            return (
              <TouchableOpacity
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedDepartment(item);
                }}
                className={`px-4 py-2 rounded-full mr-2 border ${
                  isActive
                    ? "bg-white border-white"
                    : "bg-white/15 border-white/25"
                }`}
              >
                <Text
                  className={`font-bold text-xs ${
                    isActive ? "text-[#6B4BDB]" : "text-white"
                  }`}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Bulk Actions */}
      {selectedEmployees.length > 0 && (
        <View className="px-4 py-3 bg-[#6B4BDB] border-b border-[#5A3CC4]">
          <View className="flex-row justify-between items-center mb-2.5">
            <View className="flex-row items-center">
              <CheckCheck size={18} color="#FFFFFF" />
              <Text className="text-white font-bold ml-2 text-sm">
                {selectedEmployees.length} Employees Selected
              </Text>
            </View>

            <TouchableOpacity onPress={clearSelection}>
              <Text className="text-[#EEF0FF] font-semibold text-xs">
                Clear Selection
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row">
            <TouchableOpacity
              onPress={handleSendNotification}
              className="flex-1 rounded-xl py-2.5 mr-2 flex-row justify-center items-center bg-white"
              activeOpacity={0.8}
            >
              <Bell size={16} color={COLORS.primaryDark} />
              <Text className="font-bold ml-2 text-[#6B4BDB] text-xs">
                Send Notification
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={showExportOptions}
              disabled={exporting}
              className={`flex-1 rounded-xl py-2.5 ml-2 flex-row justify-center items-center bg-[#EEF0FF] border border-[#D8D0F7] ${
                exporting ? "opacity-60" : ""
              }`}
              activeOpacity={0.8}
            >
              <Download size={16} color={COLORS.text} />
              <Text className="font-bold ml-2 text-[#263B80] text-xs">
                {exporting ? "Exporting..." : "Export List"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Loading */}
      {loading && (
        <View className="flex-1 justify-center items-center">
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text className="text-[#263B80] font-medium mt-3">
            Loading employees...
          </Text>
        </View>
      )}

      {/* Error */}
      {error && (
        <View className="flex-1 justify-center items-center px-4">
          <Text className="text-center mb-4 text-red-500 font-medium">
            {error}
          </Text>
          <TouchableOpacity
            className="px-6 py-3 rounded-xl bg-[#7B61FF]"
            onPress={() => fetchEmployees()}
          >
            <Text className="text-white font-bold">Retry</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Employee List */}
      {!loading && !error && (
        <FlatList
          data={filteredEmployees}
          renderItem={renderEmployeeCard}
          keyExtractor={(item) => item._id}
          className="px-4 pt-4"
          contentContainerStyle={{ paddingBottom: 24 }}
          extraData={[selectedEmployees, checkedInIds, checkedInNames]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchEmployees(true)}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListHeaderComponent={
            <View className="flex-row justify-between items-center mb-3">
              <Text className="font-bold text-[#263B80] text-sm">
                Showing: {filteredEmployees.length}
              </Text>

              <View className="flex-row items-center">
                {/* Filter & Sort Button */}
                <TouchableOpacity
                  onPress={openFilterModal}
                  className={`flex-row items-center px-3 py-2 rounded-xl border mr-2 ${
                    hasActiveFilterOrSort
                      ? "bg-[#6B4BDB] border-[#6B4BDB]"
                      : "bg-[#EEF0FF] border-[#D8D0F7]"
                  }`}
                >
                  <SlidersHorizontal
                    size={15}
                    color={
                      hasActiveFilterOrSort ? "#FFFFFF" : COLORS.primaryDark
                    }
                  />
                  <Text
                    className={`font-bold text-xs ml-1.5 ${
                      hasActiveFilterOrSort ? "text-white" : "text-[#6B4BDB]"
                    }`}
                  >
                    Filter
                  </Text>
                </TouchableOpacity>

                {/* Select All Button */}
                <TouchableOpacity
                  onPress={selectAllEmployees}
                  disabled={filteredEmployees.length === 0}
                  className={`flex-row items-center px-3 py-2 rounded-xl border ${
                    allFilteredSelected
                      ? "bg-[#6B4BDB] border-[#6B4BDB]"
                      : "bg-[#EEF0FF] border-[#D8D0F7]"
                  }`}
                  style={{
                    opacity: filteredEmployees.length === 0 ? 0.5 : 1,
                  }}
                >
                  {allFilteredSelected && <Check size={15} color="#FFFFFF" />}
                  <Text
                    className={`font-bold text-xs ml-1 ${
                      allFilteredSelected ? "text-white" : "text-[#6B4BDB]"
                    }`}
                  >
                    {allFilteredSelected ? "All Selected" : "Select All"}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          }
          ListEmptyComponent={
            <View className="bg-white rounded-2xl border border-[#E5E0FF] justify-center items-center py-12 px-4 mt-2">
              <View className="w-20 h-20 rounded-full bg-[#EEF0FF] items-center justify-center">
                <User size={40} color={COLORS.primaryDark} />
              </View>
              <Text className="mt-3 font-bold text-[#263B80]">
                No employees found
              </Text>
              <Text className="text-xs text-gray-500 mt-1">
                Try changing your search or filter
              </Text>
            </View>
          }
        />
      )}

      {/* Add Employee Modal */}
      <AddEmployee
        visible={showAddModal}
        onClose={() => setShowAddModal(false)}
        onAddEmployee={handleAddEmployee}
        departments={departments}
      />

      {/* Advanced Filter & Sort Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={() => setShowFilterModal(false)}
          className="flex-1 justify-center items-center px-6 bg-black/45"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className="w-full rounded-2xl p-5 bg-white border border-[#E5E0FF]"
          >
            <View className="flex-row justify-between items-center mb-4">
              <Text className="text-lg font-bold text-[#263B80]">
                Filter & Sort
              </Text>
              <TouchableOpacity
                onPress={() => setShowFilterModal(false)}
                className="p-1.5 rounded-full bg-[#EEF0FF]"
              >
                <X size={18} color={COLORS.primaryDark} />
              </TouchableOpacity>
            </View>

            {/* Status Filter */}
            <Text className="font-bold text-xs uppercase tracking-wider text-[#6B4BDB] mb-2">
              Employee Status (Today)
            </Text>
            <View className="flex-row mb-5">
              {(
                [
                  { key: "all", label: "All" },
                  { key: "active", label: "Active" },
                  { key: "inactive", label: "Inactive" },
                ] as { key: StatusFilter; label: string }[]
              ).map((item) => {
                const isSelected = tempStatusFilter === item.key;
                return (
                  <TouchableOpacity
                    key={item.key}
                    onPress={() => setTempStatusFilter(item.key)}
                    className={`flex-1 py-2.5 rounded-xl mr-2 last:mr-0 items-center border ${
                      isSelected
                        ? "bg-[#7B61FF] border-[#7B61FF]"
                        : "bg-[#F5F3FF] border-[#D8D0F7]"
                    }`}
                  >
                    <Text
                      className={`font-bold text-sm ${
                        isSelected ? "text-white" : "text-[#263B80]"
                      }`}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Sort By */}
            <Text className="font-bold text-xs uppercase tracking-wider text-[#6B4BDB] mb-2">
              Sort By
            </Text>
            <View className="mb-5">
              {(
                [
                  { key: "name_asc", label: "Name (A to Z)" },
                  { key: "name_desc", label: "Name (Z to A)" },
                  { key: "active_first", label: "Active First" },
                  { key: "newest", label: "Newest Joined" },
                  { key: "oldest", label: "Oldest Joined" },
                ] as { key: SortOption; label: string }[]
              ).map((opt) => {
                const isSelected = tempSortBy === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    onPress={() => setTempSortBy(opt.key)}
                    className={`flex-row justify-between items-center py-3 px-3 rounded-xl mb-1.5 border ${
                      isSelected
                        ? "bg-[#EEF0FF] border-[#7B61FF]"
                        : "bg-[#F5F3FF] border-transparent"
                    }`}
                  >
                    <Text
                      className={`font-semibold text-sm ${
                        isSelected ? "text-[#6B4BDB]" : "text-[#263B80]"
                      }`}
                    >
                      {opt.label}
                    </Text>
                    {isSelected && (
                      <Check
                        size={17}
                        color={COLORS.primaryDark}
                        strokeWidth={2.8}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Actions */}
            <View className="flex-row">
              <TouchableOpacity
                onPress={resetFilterModal}
                className="flex-1 items-center rounded-xl py-3 mr-2 bg-[#EEF0FF] border border-[#D8D0F7]"
              >
                <Text className="font-bold text-[#6B4BDB]">Reset</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={applyFilterModal}
                className="flex-1 items-center rounded-xl py-3 ml-2 bg-[#7B61FF]"
              >
                <Text className="font-bold text-white">Apply</Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Employee 3-Dot Menu */}
      <Modal
        visible={!!menuEmployee}
        transparent
        animationType="fade"
        onRequestClose={closeEmployeeMenu}
      >
        <TouchableOpacity
          activeOpacity={1}
          onPress={closeEmployeeMenu}
          className="flex-1 justify-center items-center px-6 bg-black/45"
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className="w-full rounded-2xl p-5 bg-white border border-[#E5E0FF]"
          >
            <Text className="text-lg font-bold mb-1 text-[#263B80]">
              {menuEmployee?.name}
            </Text>
            <Text className="text-xs mb-4 text-gray-500">
              Choose an option
            </Text>

            <TouchableOpacity
              onPress={handleViewEmployee}
              disabled={deletingEmployee}
              className="flex-row items-center py-3.5 border-b border-[#EEF0FF]"
            >
              <View className="w-9 h-9 rounded-xl bg-[#EEF0FF] items-center justify-center">
                <User size={18} color={COLORS.primaryDark} />
              </View>
              <Text className="font-semibold ml-3 text-[#263B80]">
                View Employee
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleEditEmployee}
              disabled={deletingEmployee}
              className="flex-row items-center py-3.5 border-b border-[#EEF0FF]"
            >
              <View className="w-9 h-9 rounded-xl bg-[#EEF0FF] items-center justify-center">
                <Plus size={18} color={COLORS.primaryDark} />
              </View>
              <Text className="font-semibold ml-3 text-[#263B80]">
                Edit Employee
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleMenuSelection}
              disabled={deletingEmployee}
              className="flex-row items-center py-3.5 border-b border-[#EEF0FF]"
            >
              <View className="w-9 h-9 rounded-xl bg-emerald-50 items-center justify-center">
                <Check size={18} color={COLORS.success} />
              </View>
              <Text className="font-semibold ml-3 text-[#263B80]">
                {menuEmployee && selectedEmployees.includes(menuEmployee._id)
                  ? "Deselect Employee"
                  : "Select Employee"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={confirmDeleteEmployee}
              disabled={deletingEmployee}
              className="flex-row items-center py-3.5"
            >
              <View className="w-9 h-9 rounded-xl bg-red-50 items-center justify-center">
                {deletingEmployee ? (
                  <ActivityIndicator size="small" color={COLORS.error} />
                ) : (
                  <Trash2 size={18} color={COLORS.error} />
                )}
              </View>
              <Text className="font-semibold ml-3 text-red-600">
                {deletingEmployee ? "Deleting..." : "Delete Employee"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeEmployeeMenu}
              disabled={deletingEmployee}
              className="items-center rounded-xl py-3 mt-3 bg-[#EEF0FF] border border-[#D8D0F7]"
            >
              <Text className="font-bold text-[#6B4BDB]">Cancel</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Send Notification Modal */}
      <Modal
        visible={showNotificationModal}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeNotificationModal}
      >
        <View className="flex-1 bg-[#F5F3FF]">
          <View className="flex-row justify-between items-center px-4 py-4 pt-12 bg-[#7B61FF] rounded-b-3xl shadow-md">
            <View className="flex-row items-center">
              <View className="rounded-xl p-2 mr-3 bg-white/15">
                <Bell size={20} color="#FFFFFF" />
              </View>
              <View>
                <Text className="text-lg font-bold text-white">
                  Send Notification
                </Text>
                <Text className="text-xs text-[#EEF0FF]">
                  {selectedEmployees.length} employees selected
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeNotificationModal}
              disabled={sendingNotification}
              className="p-2 rounded-full bg-white/15"
            >
              <X size={21} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            <View className="rounded-2xl p-4 mb-5 flex-row items-center bg-[#EEF0FF] border border-[#D8D0F7]">
              <View className="w-11 h-11 rounded-xl bg-white items-center justify-center border border-[#E5E0FF]">
                <CheckCheck size={22} color={COLORS.primaryDark} />
              </View>
              <View className="ml-3 flex-1">
                <Text className="font-bold text-[#263B80]">Recipients</Text>
                <Text className="text-xs mt-1 text-gray-600">
                  Notification will be saved for {selectedEmployees.length}{" "}
                  selected employee(s).
                </Text>
              </View>
            </View>

            <Text className="font-bold mb-2 text-[#263B80]">
              Notification Title *
            </Text>
            <TextInput
              value={notificationTitle}
              onChangeText={setNotificationTitle}
              placeholder="Enter notification title"
              placeholderTextColor="#9CA3AF"
              maxLength={150}
              editable={!sendingNotification}
              className="rounded-xl px-4 py-4 mb-5 bg-white border border-[#E5E0FF] text-gray-800"
            />

            <Text className="font-bold mb-2 text-[#263B80]">
              Notification Message *
            </Text>
            <TextInput
              value={notificationMessage}
              onChangeText={setNotificationMessage}
              placeholder="Write your notification message here..."
              placeholderTextColor="#9CA3AF"
              multiline
              textAlignVertical="top"
              maxLength={2000}
              editable={!sendingNotification}
              className="rounded-xl px-4 py-4 bg-white border border-[#E5E0FF] text-gray-800"
              style={{ minHeight: 160 }}
            />

            <Text className="text-right text-xs mt-2 text-[#6B4BDB]">
              {notificationMessage.length}/2000 characters
            </Text>

            <View className="rounded-2xl p-4 mt-5 bg-white border border-[#E5E0FF]">
              <Text className="font-bold mb-1 text-[#263B80]">Note</Text>
              <Text className="text-xs text-gray-500">
                This notification will appear in the selected employees' in-app
                notification list.
              </Text>
            </View>
          </ScrollView>

          <View className="flex-row p-4 bg-white border-t border-[#E5E0FF]">
            <TouchableOpacity
              onPress={closeNotificationModal}
              disabled={sendingNotification}
              className={`flex-1 rounded-xl py-4 mr-2 items-center bg-[#EEF0FF] border border-[#D8D0F7] ${
                sendingNotification ? "opacity-50" : ""
              }`}
            >
              <Text className="font-bold text-[#6B4BDB]">Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={submitNotification}
              disabled={sendingNotification}
              className={`flex-1 rounded-xl py-4 ml-2 flex-row justify-center items-center bg-[#7B61FF] ${
                sendingNotification ? "opacity-70" : ""
              }`}
            >
              {sendingNotification ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <>
                  <Send size={17} color="#FFFFFF" />
                  <Text className="font-bold text-white ml-2">
                    Send Notification
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default EmployeeManagementScreen;