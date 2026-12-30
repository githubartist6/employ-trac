import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  RefreshControl,
  Modal,
  Platform,
} from "react-native";
import DateTimePicker, {
  DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import {
  ArrowLeft,
  Plus,
  ClipboardList,
  Calendar as CalendarIcon,
  X,
} from "lucide-react-native";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import AddLeave from "../components/AddLeave";
import LeaveHistory from "../components/LeaveHistory";
import LeaveBalance from "../components/LeaveBalance";

const API_BASE_URL = "https://employ-trac.onrender.com";

const COLORS = {
  navy: "#263B80",
  purple: "#7B61FF",
  lavender: "#EEF0FF",
  background: "#F4F6FC",
  text: "#263247",
  muted: "#8791A5",
  border: "#E8ECF4",
};

const DEFAULT_FROM_DATE = new Date(2026, 0, 1); // 01 Jan 2026
const DEFAULT_TO_DATE = new Date(2027, 11, 31); // 31 Dec 2027

const formatShortDate = (date: Date | null) => {
  if (!date) return "Select";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const toLocalYMD = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

const LeaveScreen = () => {
  const navigation = useNavigation();
  const [showAddModal, setShowAddModal] = useState(false);
  const [employeeId, setEmployeeId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"Review" | "Approved" | "Rejected">(
    "Approved"
  );
  const [refreshing, setRefreshing] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(false);

  // Default From / To range: 01 Jan 2026 — 31 Dec 2027
  const [fromDate, setFromDate] = useState<Date | null>(DEFAULT_FROM_DATE);
  const [toDate, setToDate] = useState<Date | null>(DEFAULT_TO_DATE);
  const [activePreset, setActivePreset] = useState<"month" | "year" | null>(
    null
  );
  const [pickerTarget, setPickerTarget] = useState<"from" | "to" | null>(null);
  const [tempDate, setTempDate] = useState<Date>(new Date());

  const fetchEmployeeProfile = useCallback(
    async (isRefreshing = false) => {
      try {
        if (isRefreshing) setRefreshing(true);

        const token = await AsyncStorage.getItem("token");
        if (!token) {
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

        const data = await response.json();
        if (data?.success && data?.data?.profile?._id) {
          setEmployeeId(String(data.data.profile._id));
        }
      } catch (error) {
        console.error("Error fetching employee profile:", error);
      } finally {
        if (isRefreshing) setRefreshing(false);
      }
    },
    [navigation]
  );

  useEffect(() => {
    fetchEmployeeProfile();
  }, [fetchEmployeeProfile]);

  const onRefresh = () => {
    Haptics.selectionAsync();
    setRefreshTrigger((prev) => !prev);
    fetchEmployeeProfile(true);
  };

  const handleCloseAddModal = () => {
    setShowAddModal(false);
    setRefreshTrigger((prev) => !prev);
    fetchEmployeeProfile(false);
  };

  const openCalendar = (target: "from" | "to") => {
    Haptics.selectionAsync();
    const initial =
      target === "from"
        ? fromDate || toDate || new Date()
        : toDate || fromDate || new Date();
    setTempDate(initial);
    setPickerTarget(target);
  };

  const applySelectedDate = (selected: Date) => {
    setActivePreset(null);
    if (pickerTarget === "from") {
      setFromDate(selected);
      if (toDate && selected > toDate) {
        setToDate(selected);
      }
    } else if (pickerTarget === "to") {
      setToDate(selected);
      if (fromDate && selected < fromDate) {
        setFromDate(selected);
      }
    }
    setPickerTarget(null);
  };

  const handlePickerChange = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS === "android") {
      if (event.type === "dismissed") {
        setPickerTarget(null);
        return;
      }
      if (date) {
        applySelectedDate(date);
      }
      return;
    }

    if (date) {
      setTempDate(date);
    }
  };

  const clearRange = () => {
    Haptics.selectionAsync();
    setActivePreset(null);
    setFromDate(null);
    setToDate(null);
  };

  const applyPreset = (type: "month" | "year") => {
    Haptics.selectionAsync();
    const now = new Date();
    setActivePreset(type);
    if (type === "month") {
      setFromDate(new Date(now.getFullYear(), now.getMonth(), 1));
      setToDate(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    } else {
      setFromDate(new Date(now.getFullYear(), 0, 1));
      setToDate(new Date(now.getFullYear(), 11, 31));
    }
  };

  const TabButton = ({
    title,
  }: {
    title: "Review" | "Approved" | "Rejected";
  }) => (
    <TouchableOpacity
      onPress={() => {
        Haptics.selectionAsync();
        setActiveTab(title);
      }}
      activeOpacity={0.8}
      style={[styles.tabItem, activeTab === title && styles.activeTabItem]}
    >
      <Text
        style={[styles.tabText, activeTab === title && styles.activeTabText]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );

  const hasRange = Boolean(fromDate || toDate);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={COLORS.purple} />

      {/* Header Section */}
      <View style={styles.purpleHeader}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.headerTopRow}>
            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                (navigation as any).navigate("Dashboard");
              }}
              style={styles.iconBtn}
              activeOpacity={0.75}
            >
              <ArrowLeft size={21} color="#fff" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                setShowAddModal(true);
              }}
              style={styles.submitBtn}
              activeOpacity={0.8}
            >
              <Plus size={16} color="#fff" style={{ marginRight: 6 }} />
              <Text style={styles.submitBtnText}>Submit Leave</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.headerContent}>
            <View>
              <Text style={styles.headerTitle}>Leave Summary</Text>
              <Text style={styles.headerSubtitle}>Manage your time off</Text>
            </View>
            <View style={styles.illustrationPlaceholder}>
              <ClipboardList size={54} color="rgba(255,255,255,0.28)" />
            </View>
          </View>
        </SafeAreaView>
      </View>

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.purple}
          />
        }
      >
        <LeaveBalance
          refresh={refreshTrigger}
          employeeId={employeeId || undefined}
        />

        {/* Single-Strip Date Range Filter (From — To on same bar) */}
        <View style={styles.dateStripCard}>
          <View style={styles.dateStripRow}>
            <TouchableOpacity
              onPress={() => openCalendar("from")}
              activeOpacity={0.75}
              style={styles.dateSegment}
            >
              <CalendarIcon size={15} color={COLORS.purple} />
              <View style={styles.dateSegmentTextWrap}>
                <Text style={styles.dateSegmentLabel}>From</Text>
                <Text
                  style={[
                    styles.dateSegmentValue,
                    !fromDate && styles.placeholderValue,
                  ]}
                  numberOfLines={1}
                >
                  {formatShortDate(fromDate)}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.rangeDivider}>
              <Text style={styles.rangeDividerText}>—</Text>
            </View>

            <TouchableOpacity
              onPress={() => openCalendar("to")}
              activeOpacity={0.75}
              style={styles.dateSegment}
            >
              <CalendarIcon size={15} color={COLORS.navy} />
              <View style={styles.dateSegmentTextWrap}>
                <Text style={styles.dateSegmentLabel}>To</Text>
                <Text
                  style={[
                    styles.dateSegmentValue,
                    !toDate && styles.placeholderValue,
                  ]}
                  numberOfLines={1}
                >
                  {formatShortDate(toDate)}
                </Text>
              </View>
            </TouchableOpacity>

            {hasRange && (
              <TouchableOpacity
                onPress={clearRange}
                activeOpacity={0.75}
                style={styles.clearBtn}
              >
                <X size={15} color={COLORS.navy} />
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.presetRow}>
            <TouchableOpacity
              onPress={() => applyPreset("month")}
              style={[
                styles.presetChip,
                activePreset === "month" && styles.activePresetChip,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  activePreset === "month" && styles.activePresetText,
                ]}
              >
                This Month
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => applyPreset("year")}
              style={[
                styles.presetChip,
                activePreset === "year" && styles.activePresetChip,
              ]}
            >
              <Text
                style={[
                  styles.presetText,
                  activePreset === "year" && styles.activePresetText,
                ]}
              >
                This Year
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Custom Tabs */}
        <View style={styles.tabContainer}>
          <TabButton title="Review" />
          <TabButton title="Approved" />
          <TabButton title="Rejected" />
        </View>

        {/* History List Container */}
        <View style={styles.historySection}>
          <LeaveHistory
            employeeId={employeeId}
            activeTab={activeTab}
            refresh={refreshTrigger}
            {...({
              startDate: fromDate ? toLocalYMD(fromDate) : undefined,
              endDate: toDate ? toLocalYMD(toDate) : undefined,
            } as any)}
          />
        </View>
      </ScrollView>

      {/* Android Native Calendar Picker */}
      {Platform.OS === "android" && pickerTarget !== null && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="calendar"
          minimumDate={pickerTarget === "to" && fromDate ? fromDate : undefined}
          maximumDate={pickerTarget === "from" && toDate ? toDate : undefined}
          onChange={handlePickerChange}
        />
      )}

      {/* iOS Styled Purple/Lavender Calendar Modal */}
      {Platform.OS === "ios" && (
        <Modal
          visible={pickerTarget !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setPickerTarget(null)}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.calendarSheet}>
              <View style={styles.calendarHeader}>
                <View style={styles.calendarTitleRow}>
                  <CalendarIcon size={18} color="#FFFFFF" />
                  <Text style={styles.calendarHeaderTitle}>
                    {pickerTarget === "from"
                      ? "Select From Date"
                      : "Select To Date"}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setPickerTarget(null)}>
                  <X size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <View style={styles.pickerBody}>
                <DateTimePicker
                  value={tempDate}
                  mode="date"
                  display="inline"
                  themeVariant="light"
                  accentColor={COLORS.purple}
                  minimumDate={
                    pickerTarget === "to" && fromDate ? fromDate : undefined
                  }
                  maximumDate={
                    pickerTarget === "from" && toDate ? toDate : undefined
                  }
                  onChange={handlePickerChange}
                />
              </View>

              <View style={styles.calendarActions}>
                <TouchableOpacity
                  onPress={() => setPickerTarget(null)}
                  style={styles.cancelSheetBtn}
                >
                  <Text style={styles.cancelSheetText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => applySelectedDate(tempDate)}
                  style={styles.confirmSheetBtn}
                >
                  <Text style={styles.confirmSheetText}>Apply Date</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      )}

      <AddLeave
        visible={showAddModal}
        onClose={handleCloseAddModal}
        employeeId={employeeId}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  purpleHeader: {
    backgroundColor: COLORS.purple,
    paddingHorizontal: 20,
    paddingBottom: 42,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  headerTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: COLORS.navy,
  },
  submitBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "700",
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 18,
  },
  headerTitle: {
    fontSize: 27,
    fontWeight: "800",
    color: "#fff",
  },
  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255,255,255,0.85)",
    marginTop: 4,
  },
  illustrationPlaceholder: {
    marginBottom: -6,
  },
  content: {
    flex: 1,
    marginTop: -24,
    paddingHorizontal: 18,
  },
  dateStripCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  dateStripRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.lavender,
    borderRadius: 14,
    padding: 6,
  },
  dateSegment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 11,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  dateSegmentTextWrap: {
    marginLeft: 7,
    flex: 1,
  },
  dateSegmentLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: COLORS.muted,
    textTransform: "uppercase",
  },
  dateSegmentValue: {
    fontSize: 12,
    fontWeight: "700",
    color: COLORS.navy,
    marginTop: 1,
  },
  placeholderValue: {
    color: COLORS.muted,
    fontWeight: "600",
  },
  rangeDivider: {
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  rangeDividerText: {
    fontSize: 13,
    fontWeight: "800",
    color: COLORS.purple,
  },
  clearBtn: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 6,
  },
  presetRow: {
    flexDirection: "row",
    marginTop: 8,
    paddingHorizontal: 2,
    gap: 8,
  },
  presetChip: {
    backgroundColor: COLORS.lavender,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  activePresetChip: {
    backgroundColor: COLORS.purple,
  },
  presetText: {
    fontSize: 11,
    fontWeight: "700",
    color: COLORS.navy,
  },
  activePresetText: {
    color: "#FFFFFF",
  },
  tabContainer: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 5,
    marginTop: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabItem: {
    flex: 1,
    paddingVertical: 10,
    alignItems: "center",
    borderRadius: 15,
  },
  activeTabItem: {
    backgroundColor: COLORS.purple,
  },
  tabText: {
    fontSize: 13,
    color: COLORS.muted,
    fontWeight: "600",
  },
  activeTabText: {
    color: "#fff",
    fontWeight: "700",
  },
  historySection: {
    marginTop: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(38, 50, 71, 0.45)",
    justifyContent: "center",
    padding: 18,
  },
  calendarSheet: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  calendarHeader: {
    backgroundColor: COLORS.purple,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  calendarTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  calendarHeaderTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
  },
  pickerBody: {
    padding: 10,
    backgroundColor: "#FFFFFF",
  },
  calendarActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 10,
  },
  cancelSheetBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.lavender,
  },
  cancelSheetText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700",
  },
  confirmSheetBtn: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: COLORS.purple,
  },
  confirmSheetText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});

export default LeaveScreen;