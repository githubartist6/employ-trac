
import React, { useState, useEffect } from "react";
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
  StyleSheet,
  StatusBar,
  Platform,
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
import LeaveBalance from "../components/LeaveBalance";

interface LeaveRequest {
  _id: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  days: number;
}

const EmployeeLeaveScreen = () => {
  const navigation = useNavigation();
  const route = useRoute();

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [filteredRequests, setFilteredRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [employeeName, setEmployeeName] = useState("");
  const [userProfile, setUserProfile] = useState<any>(null);
  const [joiningDate, setJoiningDate] = useState<Date | null>(null);

  const [selectedMonth, setSelectedMonth] = useState(
    new Date().getMonth() + 1
  );
  const [selectedYear, setSelectedYear] = useState(
    new Date().getFullYear()
  );

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [tempSelectedDate, setTempSelectedDate] = useState(new Date());

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  const employeeId = (route.params as any)?.employeeId;

  // Parse dates without unwanted timezone shifting
  const normalizeDate = (value: string | Date): Date => {
    if (value instanceof Date) {
      return new Date(
        value.getFullYear(),
        value.getMonth(),
        value.getDate()
      );
    }

    if (!value) return new Date();

    const datePart = String(value).split("T")[0];
    const parts = datePart.split("-").map(Number);

    if (parts.length === 3 && parts.every(Number.isFinite)) {
      return new Date(parts[0], parts[1] - 1, parts[2]);
    }

    const parsed = new Date(value);

    return new Date(
      parsed.getFullYear(),
      parsed.getMonth(),
      parsed.getDate()
    );
  };

  const today = normalizeDate(new Date());

  // Use employee joining date as minimum selectable date
  const minAllowedDate = joiningDate
    ? normalizeDate(joiningDate)
    : new Date(2026, 0, 1);

  const maxAllowedDate = today;

  const getDateInRange = (date: Date) => {
    if (date < minAllowedDate) return minAllowedDate;
    if (date > maxAllowedDate) return maxAllowedDate;
    return date;
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const fetchEmployeeLeaves = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(
        `https://employ-trac.onrender.com/leave/all/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (data.success) {
        setLeaveRequests(Array.isArray(data.data) ? data.data : []);
      } else {
        Alert.alert("Error", "Failed to load leave data");
      }
    } catch (error) {
      console.error("Error fetching leaves:", error);
      Alert.alert("Error", "Failed to load leave data");
    }
  };

  const fetchEmployeeData = async () => {
    try {
      const token = await AsyncStorage.getItem("token");

      const response = await fetch(
        `https://employ-trac.onrender.com/employee/${employeeId}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (data.success && data.data) {
        const employee = data.data;

        setEmployeeName(employee.name || "");
        setUserProfile(employee);

        // Add your backend joining-date field here if it has another name.
        const joiningValue =
          employee.dateOfJoining ||
          employee.joiningDate ||
          employee.createdAt;

        if (joiningValue) {
          setJoiningDate(normalizeDate(joiningValue));
        } else {
          setJoiningDate(new Date(2026, 0, 1));
        }
      }
    } catch (error) {
      console.error("Error fetching employee data:", error);
    }
  };

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        fetchEmployeeData(),
        fetchEmployeeLeaves(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  // Keep selected date inside employee's employment period
  useEffect(() => {
    if (!joiningDate) return;

    if (selectedDate) {
      const normalized = normalizeDate(selectedDate);

      if (
        normalized < normalizeDate(joiningDate) ||
        normalized > today
      ) {
        setSelectedDate(null);
      }
    }

    if (selectedYear < normalizeDate(joiningDate).getFullYear()) {
      setSelectedYear(normalizeDate(joiningDate).getFullYear());
    }
  }, [joiningDate]);

  // Filter leave records
  useEffect(() => {
    let filtered = [...leaveRequests];

    if (selectedDate) {
      const selected = normalizeDate(selectedDate);

      filtered = filtered.filter((leave) => {
        const start = normalizeDate(leave.startDate);
        const end = normalizeDate(leave.endDate);

        // Include leave if selected date falls anywhere in its range
        return selected >= start && selected <= end;
      });
    } else {
      const monthStart = new Date(
        selectedYear,
        selectedMonth - 1,
        1
      );

      const monthEnd = new Date(
        selectedYear,
        selectedMonth,
        0
      );

      filtered = filtered.filter((leave) => {
        const start = normalizeDate(leave.startDate);
        const end = normalizeDate(leave.endDate);

        // Include leaves overlapping the selected month
        return start <= monthEnd && end >= monthStart;
      });
    }

    setFilteredRequests(filtered);
  }, [
    leaveRequests,
    selectedMonth,
    selectedYear,
    selectedDate,
  ]);

  const openDatePicker = () => {
    const initialDate = selectedDate || today;

    setTempSelectedDate(getDateInRange(initialDate));
    setShowDatePicker(true);
  };

  const applySelectedDate = () => {
    const normalized = normalizeDate(tempSelectedDate);

    if (
      normalized < minAllowedDate ||
      normalized > maxAllowedDate
    ) {
      Alert.alert(
        "Invalid Date",
        `Select a date between ${formatDate(minAllowedDate)} and ${formatDate(maxAllowedDate)}.`
      );
      return;
    }

    setSelectedDate(normalized);
    setSelectedMonth(normalized.getMonth() + 1);
    setSelectedYear(normalized.getFullYear());
    setShowDatePicker(false);
  };

  const onAndroidDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);

    if (event.type === "set" && date) {
      const normalized = normalizeDate(date);

      if (
        normalized >= minAllowedDate &&
        normalized <= maxAllowedDate
      ) {
        setSelectedDate(normalized);
        setSelectedMonth(normalized.getMonth() + 1);
        setSelectedYear(normalized.getFullYear());
      }
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "approved":
        return <CheckCircle size={18} color="#10B981" />;
      case "rejected":
        return <XCircle size={18} color="#EF4444" />;
      default:
        return <Clock size={18} color="#F59E0B" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "approved":
        return "#10B981";
      case "rejected":
        return "#EF4444";
      default:
        return "#F59E0B";
    }
  };

  const exportLeaves = () => {
    if (filteredRequests.length === 0) {
      Alert.alert("No Records", "There are no leave records to export.");
      return;
    }

    setShowExportModal(true);
  };

  const getExportData = () => {
    return filteredRequests.map((leave) => ({
      "Leave Type": leave.leaveType,
      "Start Date": normalizeDate(leave.startDate).toLocaleDateString(),
      "End Date": normalizeDate(leave.endDate).toLocaleDateString(),
      Days: leave.days,
      Status: leave.status,
      Reason: leave.reason || "",
    }));
  };

  const exportToCSV = async () => {
    try {
      const csvData = getExportData();

      const csvString = [
        Object.keys(csvData[0]).join(","),
        ...csvData.map((row) =>
          Object.values(row)
            .map((val) => `"${String(val).replace(/"/g, '""')}"`)
            .join(",")
        ),
      ].join("\n");

      await Share.share({
        message: csvString,
        title: "Leave Records - CSV",
      });

      setShowExportModal(false);
    } catch (error) {
      Alert.alert("Error", "Failed to export CSV");
    }
  };

  const exportToExcel = async () => {
    try {
      const excelData = getExportData();

      const excelString = [
        Object.keys(excelData[0]).join("\t"),
        ...excelData.map((row) =>
          Object.values(row)
            .map((val) => `"${String(val).replace(/"/g, '""')}"`)
            .join("\t")
        ),
      ].join("\n");

      await Share.share({
        message: excelString,
        title: "Leave Records - Excel",
      });

      setShowExportModal(false);
    } catch (error) {
      Alert.alert("Error", "Failed to export Excel");
    }
  };

  const exportToPDF = async () => {
    try {
      let pdfContent = "Leave Records Report\n\n";
      pdfContent += `Employee: ${employeeName || "Employee"}\n`;

      pdfContent += selectedDate
        ? `Selected Date: ${formatDate(selectedDate)}\n\n`
        : `Period: ${new Date(
            selectedYear,
            selectedMonth - 1
          ).toLocaleString("en-IN", {
            month: "long",
          })} ${selectedYear}\n\n`;

      pdfContent += "Leave Type\tStart Date\tEnd Date\tDays\tStatus\tReason\n";

      filteredRequests.forEach((leave) => {
        pdfContent += `${leave.leaveType}\t${normalizeDate(
          leave.startDate
        ).toLocaleDateString()}\t${normalizeDate(
          leave.endDate
        ).toLocaleDateString()}\t${leave.days}\t${leave.status}\t${leave.reason || ""}\n`;
      });

      await Share.share({
        message: pdfContent,
        title: "Leave Records - PDF",
      });

      setShowExportModal(false);
    } catch (error) {
      Alert.alert("Error", "Failed to export PDF");
    }
  };

  const renderLeaveItem = ({ item }: { item: LeaveRequest }) => (
    <View style={styles.leaveCard}>
      <View style={styles.leaveCardHeader}>
        <View style={styles.typeRow}>
          <View style={styles.iconCircle}>
            <FileText size={18} color="#6B7280" />
          </View>

          <View style={{ marginLeft: 12, flex: 1 }}>
            <Text style={styles.leaveType}>{item.leaveType}</Text>

            <Text style={styles.leaveRange}>
              {normalizeDate(item.startDate).toLocaleDateString()} -{" "}
              {normalizeDate(item.endDate).toLocaleDateString()}
            </Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          {getStatusIcon(item.status)}

          <View
            style={[
              styles.statusPill,
              { backgroundColor: `${getStatusColor(item.status)}22` },
            ]}
          >
            <Text
              style={[
                styles.statusText,
                { color: getStatusColor(item.status) },
              ]}
            >
              {item.status.charAt(0).toUpperCase() + item.status.slice(1)}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.leaveBody}>
        <View style={styles.dayBlock}>
          <Text style={styles.dayNumber}>{item.days}</Text>
          <Text style={styles.dayLabel}>Days</Text>
        </View>

        <View style={{ flex: 1 }}>
          {item.reason ? (
            <>
              <Text style={styles.reasonTitle}>Reason</Text>
              <Text style={styles.reasonText}>{item.reason}</Text>
            </>
          ) : (
            <Text style={styles.noReason}>No reason provided</Text>
          )}
        </View>
      </View>
    </View>
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={styles.loadingText}>Loading leave data...</Text>
      </SafeAreaView>
    );
  }

  const firstYear = joiningDate
    ? normalizeDate(joiningDate).getFullYear()
    : 2026;

  const currentYear = today.getFullYear();

  const availableYears = Array.from(
    { length: Math.max(1, currentYear - firstYear + 1) },
    (_, i) => firstYear + i
  );

  const availableMonths = Array.from(
    { length: 12 },
    (_, i) => i + 1
  ).filter((month) => {
    const monthStart = new Date(selectedYear, month - 1, 1);
    const monthEnd = new Date(selectedYear, month, 0);

    return (
      monthEnd >= minAllowedDate &&
      monthStart <= maxAllowedDate
    );
  });

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6B4BDB" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
          />
        }
      >
        {/* Header */}
        <View
          style={{ backgroundColor: "#7B61FF" }}
          className="pt-12 pb-6 px-4 rounded-b-3xl"
        >
          <View className="flex-row justify-between items-center mb-6">
            <TouchableOpacity
              style={{ flexDirection: "row", alignItems: "center" }}
              onPress={() => navigation.goBack()}
            >
              <ArrowLeft size={26} color="#FFFFFF" />

              <Text
                style={{
                  color: "#FFFFFF",
                  fontWeight: "600",
                  marginLeft: 6,
                  fontSize: 16,
                }}
              >
                Back
              </Text>
            </TouchableOpacity>

            <Text
              style={{
                fontSize: 20,
                fontWeight: "700",
                color: "#FFFFFF",
              }}
            >
              {employeeName
                ? `${employeeName}'s Leaves`
                : "Employee Leaves"}
            </Text>

            <TouchableOpacity onPress={exportLeaves}>
              <Download size={26} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Profile Card */}
          <View className="bg-white rounded-2xl p-4 flex-row items-center shadow-md">
            <Image
              source={{
                uri: userProfile?.profilePicture
                  ? `https://employ-trac.onrender.com/${userProfile.profilePicture}`
                  : "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=900&auto=format&fit=crop&q=60",
              }}
              className="w-16 h-16 rounded-full"
            />

            <View className="ml-4 flex-1">
              <Text className="text-[#212121] font-bold text-lg">
                {userProfile?.name}
              </Text>

              <Text className="text-[#757575]">
                {userProfile?.position}
              </Text>

              <Text className="text-[#757575] text-sm">
                {userProfile?.department}
              </Text>
            </View>
          </View>
        </View>

        {/* Leave Balance */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Leave Balance</Text>
          <LeaveBalance employeeId={employeeId} refresh={refreshing} />
        </View>

        {/* Filters */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Filters</Text>

          <View style={styles.filterCard}>
            <View style={styles.pickerRow}>
              <View style={styles.pickerContainer}>
                <Text style={styles.pickerLabel}>Month</Text>

                <View style={styles.pickerBox}>
                  <Picker
                    selectedValue={selectedMonth}
                    onValueChange={(value) => {
                      setSelectedMonth(Number(value));
                      setSelectedDate(null);
                    }}
                    style={styles.picker}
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

              <View style={styles.pickerContainer}>
                <Text style={styles.pickerLabel}>Year</Text>

                <View style={styles.pickerBox}>
                  <Picker
                    selectedValue={selectedYear}
                    onValueChange={(value) => {
                      const year = Number(value);
                      setSelectedYear(year);
                      setSelectedDate(null);

                      const validMonths = Array.from(
                        { length: 12 },
                        (_, i) => i + 1
                      ).filter((month) => {
                        const start = new Date(year, month - 1, 1);
                        const end = new Date(year, month, 0);

                        return (
                          end >= minAllowedDate &&
                          start <= maxAllowedDate
                        );
                      });

                      if (
                        validMonths.length &&
                        !validMonths.includes(selectedMonth)
                      ) {
                        setSelectedMonth(validMonths[0]);
                      }
                    }}
                    style={styles.picker}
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

            {/* Date Filter */}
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

            {selectedDate && (
              <TouchableOpacity
                onPress={() => setSelectedDate(null)}
                className="mt-3 items-center rounded-xl bg-gray-50 py-2"
              >
                <Text className="text-sm font-semibold text-red-500">
                  Clear Date Filter
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Leave Requests */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Leave Requests</Text>

          <View style={styles.listCard}>
            {filteredRequests.length > 0 ? (
              <FlatList
                data={filteredRequests}
                renderItem={renderLeaveItem}
                keyExtractor={(item) => item._id}
                scrollEnabled={false}
                showsVerticalScrollIndicator={false}
              />
            ) : (
              <View style={styles.emptyBlock}>
                <Calendar size={32} color="#9CA3AF" />

                <Text style={styles.emptyText}>
                  No leave records found for selected filters
                </Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* iOS Date Picker Modal */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showDatePicker}
          transparent
          animationType="slide"
          statusBarTranslucent
          onRequestClose={() => setShowDatePicker(false)}
        >
          <View style={styles.dateModalOverlay}>
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => setShowDatePicker(false)}
              style={styles.dateModalBackdrop}
            />

            <View style={styles.dateModalCard}>
              <View style={styles.dateModalHeader}>
                <TouchableOpacity
                  onPress={() => setShowDatePicker(false)}
                  style={styles.cancelButton}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>

                <Text style={styles.dateModalTitle}>Select Date</Text>

                <TouchableOpacity
                  onPress={applySelectedDate}
                  style={styles.applyButton}
                >
                  <Text style={styles.applyButtonText}>Apply</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.dateModalSubtitle}>
                Select a date within your employment period
              </Text>

              <DateTimePicker
                value={getDateInRange(tempSelectedDate)}
                mode="date"
                display="spinner"
                minimumDate={minAllowedDate}
                maximumDate={maxAllowedDate}
                themeVariant="light"
                onChange={(event, date) => {
                  if (date) {
                    setTempSelectedDate(date);
                  }
                }}
                style={styles.iosDatePicker}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Native Date Picker */}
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

      {/* Export Modal */}
      <Modal
        visible={showExportModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowExportModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Export Leave Records
            </Text>

            <TouchableOpacity
              style={[styles.modalAction, { backgroundColor: "#6B4BDB" }]}
              onPress={exportToCSV}
            >
              <Text style={styles.modalActionText}>Export as CSV</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalAction, { backgroundColor: "#3B82F6" }]}
              onPress={exportToExcel}
            >
              <Text style={styles.modalActionText}>Export as Excel</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalAction, { backgroundColor: "#EF4444" }]}
              onPress={exportToPDF}
            >
              <Text style={styles.modalActionText}>Export as PDF</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.modalAction, { backgroundColor: "#6B7280" }]}
              onPress={() => setShowExportModal(false)}
            >
              <Text style={styles.modalActionText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5F7FB",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#6B4BDB",
  },

  loadingText: {
    marginTop: 12,
    color: "#FFFFFF",
  },

  section: {
    paddingHorizontal: 16,
    marginTop: 18,
  },

  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#111827",
    marginBottom: 12,
  },

  filterCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },

  pickerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },

  pickerContainer: {
    flex: 1,
    minWidth: 0,
  },

  pickerLabel: {
    color: "#6B7280",
    fontSize: 12,
    fontWeight: "600",
    marginBottom: 8,
  },

  pickerBox: {
    height: 54,
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
    borderRadius: 12,
    backgroundColor: "#FFFFFF",
    overflow: "hidden",
  },

  picker: {
    height: 54,
    width: "100%",
    color: "#111827",
  },

  listCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },

  leaveCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#F3F4F6",
  },

  leaveCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  typeRow: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },

  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
  },

  leaveType: {
    fontSize: 15,
    fontWeight: "700",
    color: "#111827",
  },

  leaveRange: {
    color: "#6B7280",
    marginTop: 4,
    fontSize: 12,
  },

  statusRow: {
    alignItems: "flex-end",
  },

  statusPill: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },

  statusText: {
    fontWeight: "700",
    fontSize: 12,
  },

  leaveBody: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 12,
  },

  dayBlock: {
    width: 72,
    height: 72,
    borderRadius: 10,
    backgroundColor: "#F8FAFC",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  dayNumber: {
    fontSize: 20,
    fontWeight: "800",
    color: "#111827",
  },

  dayLabel: {
    color: "#6B7280",
    fontSize: 12,
  },

  reasonTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#111827",
  },

  reasonText: {
    color: "#6B7280",
    marginTop: 6,
  },

  noReason: {
    color: "#9CA3AF",
  },

  emptyBlock: {
    padding: 32,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },

  emptyText: {
    color: "#6B7280",
    textAlign: "center",
  },

  dateModalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.48)",
  },

  dateModalBackdrop: {
    flex: 1,
  },

  dateModalCard: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: Platform.OS === "ios" ? 32 : 20,
    minHeight: 320,
    maxHeight: 380,
  },

  dateModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },

  dateModalTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#111827",
  },

  cancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: "#F3F4F6",
    borderRadius: 10,
  },

  cancelButtonText: {
    color: "#6B7280",
    fontWeight: "600",
    fontSize: 13,
  },

  applyButton: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    backgroundColor: "#6B4BDB",
    borderRadius: 10,
  },

  applyButtonText: {
    color: "#FFFFFF",
    fontWeight: "700",
    fontSize: 13,
  },

  dateModalSubtitle: {
    color: "#9CA3AF",
    textAlign: "center",
    fontSize: 12,
    marginBottom: 8,
  },

  iosDatePicker: {
    height: 180,
    width: "100%",
  },

  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.45)",
    padding: 20,
  },

  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
  },

  modalTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#111827",
    marginBottom: 12,
  },

  modalAction: {
    width: "100%",
    paddingVertical: 13,
    borderRadius: 10,
    marginTop: 8,
    alignItems: "center",
  },

  modalActionText: {
    color: "#FFFFFF",
    fontWeight: "700",
  },
});

export default EmployeeLeaveScreen;
