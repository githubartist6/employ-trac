
import React, { useState, useEffect } from "react";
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
} from "react-native";

import {
  Search,
  User,
  Mail,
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
} from "lucide-react-native";

import {
  useNavigation,
  NavigationProp,
} from "@react-navigation/native";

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
}

const API = "https://employ-trac.onrender.com";

const COLORS = {
  primary: "#7B61FF",
  primaryDark: "#6B46FF",
  secondary: "#2196F3",
  success: "#16A34A",
  warning: "#F59E0B",
  error: "#EF4444",
  neutral: "#6B7280",
  background: "#F6F7FB",
  card: "#FFFFFF",
  border: "#E5E7EB",
  text: "#1F2937",
  secondaryText: "#6B7280",
};

const EmployeeManagementScreen = () => {
  const navigation = useNavigation<NavigationProp<RootStackParamList>>();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All");

  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [sendingNotification, setSendingNotification] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [departments, setDepartments] = useState<string[]>(["All"]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);

  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");

  const [menuEmployee, setMenuEmployee] = useState<Employee | null>(null);

  // Fetch Employees
  const fetchEmployees = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = await AsyncStorage.getItem("token");

      if (!token) {
        setError("Authentication token not found. Please login again.");
        return;
      }

      const response = await fetch(`${API}/employee`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Status ${response.status}`);
      }

      const body = await response.json();

      if (body?.success && Array.isArray(body.data)) {
        setEmployees(body.data);

        const uniqueDepartments = Array.from(
          new Set(
            body.data
              .map((emp: Employee) => emp.department)
              .filter(Boolean)
          )
        ) as string[];

        setDepartments(["All", ...uniqueDepartments]);

        const existingIds = new Set(
          body.data.map((emp: Employee) => emp._id)
        );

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
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Filter Employees
  const filteredEmployees = employees.filter((employee) => {
    const query = searchQuery.toLowerCase();

    const matchesSearch =
      employee.name?.toLowerCase().includes(query) ||
      employee.email?.toLowerCase().includes(query) ||
      employee.position?.toLowerCase().includes(query) ||
      employee.department?.toLowerCase().includes(query);

    const matchesDepartment =
      selectedDepartment === "All" ||
      employee.department === selectedDepartment;

    return matchesSearch && matchesDepartment;
  });

  // Selected Employee Data
  const selectedEmployeeData = employees.filter((employee) =>
    selectedEmployees.includes(employee._id)
  );

  // Select All / Clear All
  const allFilteredSelected =
    filteredEmployees.length > 0 &&
    filteredEmployees.every((emp) =>
      selectedEmployees.includes(emp._id)
    );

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

  // Select / Deselect Individual Employee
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
      setDepartments((prev) => [
        ...prev,
        newEmployee.department!,
      ]);
    }
  };

  // Employee Menu
  const openEmployeeMenu = (employee: Employee) => {
    setMenuEmployee(employee);
  };

  const closeEmployeeMenu = () => {
    setMenuEmployee(null);
  };

  const handleViewEmployee = () => {
    if (!menuEmployee) return;

    const employeeId = menuEmployee._id;
    closeEmployeeMenu();

    navigation.navigate("EmployeeDetails", {
      employeeId,
    });
  };

  const handleEditEmployee = () => {
    if (!menuEmployee) return;

    const employeeId = menuEmployee._id;
    closeEmployeeMenu();

    navigation.navigate("EmployeeDetails", {
      employeeId,
    });
  };

  const handleMenuSelection = () => {
    if (!menuEmployee) return;

    toggleEmployeeSelection(menuEmployee._id);
    closeEmployeeMenu();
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

  // Close Notification Modal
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

      const response = await fetch(
        `${API}/notifications/admin/send`,
        {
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
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to send notification."
        );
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
        { wch: 30 },
        { wch: 16 },
        { wch: 20 },
        { wch: 20 },
        { wch: 18 },
        { wch: 30 },
      ];

      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        "Employees"
      );

      const base64 = XLSX.write(workbook, {
        type: "base64",
        bookType: "xlsx",
      });

      const fileUri =
        `${FileSystem.cacheDirectory}Employee_List_${Date.now()}.xlsx`;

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
        {
          text: "Excel (.xlsx)",
          onPress: exportToExcel,
        },
        {
          text: "PDF (.pdf)",
          onPress: exportToPDF,
        },
      ]
    );
  };

  // Employee Card
  const renderEmployeeCard = ({
    item,
  }: {
    item: Employee;
  }) => {
    const isSelected = selectedEmployees.includes(item._id);

    return (
      <View
        className="rounded-xl p-4 mb-3"
        style={{
          backgroundColor: isSelected ? "#F2EFFF" : COLORS.card,
          borderWidth: isSelected ? 1.5 : 1,
          borderColor: isSelected ? COLORS.primary : COLORS.border,
          elevation: isSelected ? 2 : 1,
        }}
      >
        <TouchableOpacity
          className="flex-row items-center"
          activeOpacity={0.8}
          onPress={() =>
            navigation.navigate("EmployeeDetails", {
              employeeId: item._id,
            })
          }
        >
          <View className="relative">
            <Image
              source={{
                uri: item.profilePicture
                  ? `${API}/${item.profilePicture}`
                  : "https://via.placeholder.com/48",
              }}
              className="w-14 h-14 rounded-full mr-3"
            />

            {isSelected && (
              <View
                className="absolute -top-1 -left-1 w-5 h-5 rounded-full items-center justify-center"
                style={{ backgroundColor: COLORS.primary }}
              >
                <Check size={13} color="#FFFFFF" strokeWidth={3} />
              </View>
            )}
          </View>

          <View className="flex-1">
            <Text
              className="font-bold text-lg"
              style={{ color: COLORS.text }}
            >
              {item.name}
            </Text>

            <Text style={{ color: COLORS.secondaryText }}>
              {item.position || "N/A"}
            </Text>

            <View className="flex-row mt-2 items-center">
              <Building size={14} color={COLORS.secondaryText} />

              <Text
                className="text-sm ml-1"
                style={{ color: COLORS.secondaryText }}
              >
                {item.department || "N/A"}
              </Text>
            </View>

            <View className="flex-row mt-1 items-center">
              <Mail size={14} color={COLORS.secondaryText} />

              <Text
                className="text-sm ml-1"
                style={{ color: COLORS.secondaryText }}
              >
                {item.email}
              </Text>
            </View>

            {item.dateOfJoining && (
              <View className="flex-row mt-1 items-center">
                <Calendar size={14} color={COLORS.secondaryText} />

                <Text
                  className="text-sm ml-1"
                  style={{ color: COLORS.secondaryText }}
                >
                  {new Date(item.dateOfJoining).toLocaleDateString()}
                </Text>
              </View>
            )}
          </View>

          <View className="items-center">
            {isSelected && (
              <View
                className="rounded-full px-2 py-1 mb-2"
                style={{ backgroundColor: "#E7E0FF" }}
              >
                <Text
                  className="text-xs font-bold"
                  style={{ color: COLORS.primaryDark }}
                >
                  Selected
                </Text>
              </View>
            )}

            <TouchableOpacity
              className="p-2"
              onPress={(event) => {
                event.stopPropagation();
                openEmployeeMenu(item);
              }}
            >
              <MoreVertical size={21} color={COLORS.neutral} />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: COLORS.background }}
    >
      {/* Header */}
      <View
        className="pt-12 pb-4 px-4"
        style={{
          backgroundColor: COLORS.card,
          elevation: 2,
        }}
      >
        <View className="flex-row justify-between items-center mb-4 mt-2">
          <View>
            <Text
              className="text-2xl font-bold"
              style={{ color: COLORS.text }}
            >
              Employee Management
            </Text>

            <Text
              className="text-sm mt-1"
              style={{ color: COLORS.secondaryText }}
            >
              Manage your employees
            </Text>
          </View>

          <TouchableOpacity
            className="rounded-full p-3"
            style={{ backgroundColor: COLORS.primary }}
            onPress={() => setShowAddModal(true)}
            activeOpacity={0.8}
          >
            <Plus size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View
          className="flex-row items-center rounded-xl px-3 py-2 mb-3"
          style={{
            backgroundColor: COLORS.background,
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <Search size={20} color={COLORS.neutral} />

          <TextInput
            className="flex-1 ml-2"
            style={{ color: COLORS.text }}
            placeholder="Search employees..."
            placeholderTextColor={COLORS.neutral}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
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
                onPress={() => setSelectedDepartment(item)}
                className="px-4 py-2 rounded-full mr-2"
                style={{
                  backgroundColor: isActive
                    ? COLORS.primary
                    : COLORS.background,
                  borderWidth: 1,
                  borderColor: isActive
                    ? COLORS.primary
                    : COLORS.border,
                }}
              >
                <Text
                  className="font-semibold"
                  style={{
                    color: isActive ? "#FFFFFF" : COLORS.secondaryText,
                  }}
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
        <View
          className="px-4 py-3"
          style={{ backgroundColor: COLORS.primary }}
        >
          <View className="flex-row justify-between items-center mb-3">
            <View className="flex-row items-center">
              <CheckCheck size={19} color="#FFFFFF" />

              <Text className="text-white font-bold ml-2">
                {selectedEmployees.length} Employees Selected
              </Text>
            </View>

            <TouchableOpacity onPress={clearSelection}>
              <Text className="text-white font-semibold">
                Clear Selection
              </Text>
            </TouchableOpacity>
          </View>

          <View className="flex-row">
            {/* Send Notification */}
            <TouchableOpacity
              onPress={handleSendNotification}
              className="flex-1 rounded-lg py-3 mr-2 flex-row justify-center items-center"
              style={{ backgroundColor: "#FFFFFF" }}
              activeOpacity={0.8}
            >
              <Bell size={18} color={COLORS.primary} />

              <Text
                className="font-bold ml-2"
                style={{ color: COLORS.primary }}
              >
                Send Notification
              </Text>
            </TouchableOpacity>

            {/* Export */}
            <TouchableOpacity
              onPress={showExportOptions}
              disabled={exporting}
              className="flex-1 rounded-lg py-3 ml-2 flex-row justify-center items-center"
              style={{
                backgroundColor: "#FFFFFF",
                opacity: exporting ? 0.6 : 1,
              }}
              activeOpacity={0.8}
            >
              <Download size={18} color={COLORS.secondary} />

              <Text
                className="font-bold ml-2"
                style={{ color: COLORS.secondary }}
              >
                {exporting ? "Exporting..." : "Export List"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Loading */}
      {loading && (
        <View className="flex-1 justify-center items-center">
          <Text style={{ color: COLORS.secondaryText }}>
            Loading employees...
          </Text>
        </View>
      )}

      {/* Error */}
      {error && (
        <View className="flex-1 justify-center items-center px-4">
          <Text
            className="text-center mb-4"
            style={{ color: COLORS.error }}
          >
            {error}
          </Text>

          <TouchableOpacity
            className="px-4 py-2 rounded-lg"
            style={{ backgroundColor: COLORS.primary }}
            onPress={fetchEmployees}
          >
            <Text className="text-white font-semibold">Retry</Text>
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
          extraData={selectedEmployees}
          ListHeaderComponent={
            <View className="flex-row justify-between items-center mb-3">
              <Text
                className="font-semibold"
                style={{ color: COLORS.secondaryText }}
              >
                Total Employees: {filteredEmployees.length}
              </Text>

              <TouchableOpacity
                onPress={selectAllEmployees}
                disabled={filteredEmployees.length === 0}
                className="flex-row items-center px-3 py-2 rounded-lg"
                style={{
                  backgroundColor: allFilteredSelected
                    ? COLORS.primary
                    : "#EEE9FF",
                  borderWidth: 1,
                  borderColor: COLORS.primary,
                  opacity: filteredEmployees.length === 0 ? 0.5 : 1,
                }}
                activeOpacity={0.8}
              >
                {allFilteredSelected && (
                  <Check size={16} color="#FFFFFF" />
                )}

                <Text
                  className="font-bold ml-1"
                  style={{
                    color: allFilteredSelected
                      ? "#FFFFFF"
                      : COLORS.primary,
                  }}
                >
                  {allFilteredSelected ? "All Selected" : "Select All"}
                </Text>
              </TouchableOpacity>
            </View>
          }
          ListEmptyComponent={
            <View className="flex-1 justify-center items-center py-10">
              <User size={48} color={COLORS.neutral} />

              <Text
                className="mt-2"
                style={{ color: COLORS.secondaryText }}
              >
                No employees found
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
          className="flex-1 justify-center items-center px-6"
          style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        >
          <TouchableOpacity
            activeOpacity={1}
            onPress={() => {}}
            className="w-full rounded-2xl p-5"
            style={{ backgroundColor: COLORS.card }}
          >
            <Text
              className="text-lg font-bold mb-1"
              style={{ color: COLORS.text }}
            >
              {menuEmployee?.name}
            </Text>

            <Text
              className="text-sm mb-4"
              style={{ color: COLORS.secondaryText }}
            >
              Choose an option
            </Text>

            <TouchableOpacity
              onPress={handleViewEmployee}
              className="flex-row items-center py-3"
            >
              <User size={19} color={COLORS.primary} />
              <Text
                className="font-semibold ml-3"
                style={{ color: COLORS.text }}
              >
                View Employee
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleEditEmployee}
              className="flex-row items-center py-3"
            >
              <Plus size={19} color={COLORS.secondary} />
              <Text
                className="font-semibold ml-3"
                style={{ color: COLORS.text }}
              >
                Edit Employee
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleMenuSelection}
              className="flex-row items-center py-3"
            >
              <Check size={19} color={COLORS.success} />
              <Text
                className="font-semibold ml-3"
                style={{ color: COLORS.text }}
              >
                {menuEmployee &&
                selectedEmployees.includes(menuEmployee._id)
                  ? "Deselect Employee"
                  : "Select Employee"}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={closeEmployeeMenu}
              className="items-center rounded-lg py-3 mt-3"
              style={{ backgroundColor: COLORS.background }}
            >
              <Text
                className="font-bold"
                style={{ color: COLORS.neutral }}
              >
                Cancel
              </Text>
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
        <View className="flex-1" style={{ backgroundColor: COLORS.background }}>
          {/* Modal Header */}
          <View
            className="flex-row justify-between items-center px-4 py-4"
            style={{
              backgroundColor: COLORS.card,
              borderBottomWidth: 1,
              borderBottomColor: COLORS.border,
            }}
          >
            <View className="flex-row items-center">
              <View
                className="rounded-full p-2 mr-3"
                style={{ backgroundColor: "#EEE9FF" }}
              >
                <Bell size={21} color={COLORS.primary} />
              </View>

              <View>
                <Text
                  className="text-lg font-bold"
                  style={{ color: COLORS.text }}
                >
                  Send Notification
                </Text>

                <Text
                  className="text-xs"
                  style={{ color: COLORS.secondaryText }}
                >
                  {selectedEmployees.length} employees selected
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={closeNotificationModal}
              disabled={sendingNotification}
              className="p-2"
            >
              <X size={24} color={COLORS.neutral} />
            </TouchableOpacity>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ padding: 16 }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Selected Employees */}
            <View
              className="rounded-xl p-4 mb-5 flex-row items-center"
              style={{
                backgroundColor: "#EEE9FF",
                borderWidth: 1,
                borderColor: "#D9CEFF",
              }}
            >
              <CheckCheck size={22} color={COLORS.primary} />

              <View className="ml-3 flex-1">
                <Text
                  className="font-bold"
                  style={{ color: COLORS.primaryDark }}
                >
                  Recipients
                </Text>

                <Text
                  className="text-sm mt-1"
                  style={{ color: COLORS.secondaryText }}
                >
                  Notification will be saved for {selectedEmployees.length} selected employee(s).
                </Text>
              </View>
            </View>

            {/* Title */}
            <Text
              className="font-bold mb-2"
              style={{ color: COLORS.text }}
            >
              Notification Title *
            </Text>

            <TextInput
              value={notificationTitle}
              onChangeText={setNotificationTitle}
              placeholder="Enter notification title"
              placeholderTextColor={COLORS.neutral}
              maxLength={150}
              editable={!sendingNotification}
              className="rounded-xl px-4 py-4 mb-5"
              style={{
                backgroundColor: COLORS.card,
                borderWidth: 1,
                borderColor: COLORS.border,
                color: COLORS.text,
              }}
            />

            {/* Message */}
            <Text
              className="font-bold mb-2"
              style={{ color: COLORS.text }}
            >
              Notification Message *
            </Text>

            <TextInput
              value={notificationMessage}
              onChangeText={setNotificationMessage}
              placeholder="Write your notification message here..."
              placeholderTextColor={COLORS.neutral}
              multiline
              textAlignVertical="top"
              maxLength={2000}
              editable={!sendingNotification}
              className="rounded-xl px-4 py-4"
              style={{
                minHeight: 160,
                backgroundColor: COLORS.card,
                borderWidth: 1,
                borderColor: COLORS.border,
                color: COLORS.text,
              }}
            />

            <Text
              className="text-right text-xs mt-2"
              style={{ color: COLORS.secondaryText }}
            >
              {notificationMessage.length}/2000 characters
            </Text>

            <View
              className="rounded-xl p-4 mt-5"
              style={{
                backgroundColor: COLORS.card,
                borderWidth: 1,
                borderColor: COLORS.border,
              }}
            >
              <Text
                className="font-bold mb-1"
                style={{ color: COLORS.text }}
              >
                Note
              </Text>

              <Text
                className="text-sm"
                style={{ color: COLORS.secondaryText }}
              >
                This notification will appear in the selected employees' in-app notification list.
              </Text>
            </View>
          </ScrollView>

          {/* Footer Buttons */}
          <View
            className="flex-row p-4"
            style={{
              backgroundColor: COLORS.card,
              borderTopWidth: 1,
              borderTopColor: COLORS.border,
            }}
          >
            <TouchableOpacity
              onPress={closeNotificationModal}
              disabled={sendingNotification}
              className="flex-1 rounded-xl py-4 mr-2 items-center"
              style={{
                backgroundColor: COLORS.background,
                opacity: sendingNotification ? 0.5 : 1,
              }}
            >
              <Text
                className="font-bold"
                style={{ color: COLORS.neutral }}
              >
                Cancel
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={submitNotification}
              disabled={sendingNotification}
              className="flex-1 rounded-xl py-4 ml-2 flex-row justify-center items-center"
              style={{
                backgroundColor: COLORS.primary,
                opacity: sendingNotification ? 0.7 : 1,
              }}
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
