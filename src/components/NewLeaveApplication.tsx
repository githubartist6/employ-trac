import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  ScrollView,
  Modal,
  ActivityIndicator,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import {
  Calendar,
  FileText,
  Upload,
  AlertCircle,
  CheckCircle2,
  Sparkles,
} from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const API_URL = "https://employ-trac.onrender.com";

const leaveTypes = [
  { key: "CL-CasualLeave", label: "Casual Leave", limit: 6 },
  { key: "SL-SickLeave", label: "Sick Leave", limit: 6 },
  { key: "EL-EarnedLeave", label: "Earned Leave", limit: 12 },
];

interface FormData {
  [key: string]: string | null;
  startDate: string;
  endDate: string;
  leaveType: string;
  reason: string;
  attachment: string | null;
}

interface ExistingLeaveRange {
  startDate: string;
  endDate: string;
  status: string;
}

interface NewLeaveApplicationProps {
  employeeId?: string | null;
  onSuccess?: () => void;
}

const NewLeaveApplication: React.FC<NewLeaveApplicationProps> = ({
  employeeId,
  onSuccess,
}) => {
  const [formData, setFormData] = useState<FormData>({
    startDate: "",
    endDate: "",
    leaveType: "",
    reason: "",
    attachment: null,
  });

  const [errors, setErrors] = useState({
    startDate: "",
    endDate: "",
    reason: "",
  });

  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<"start" | "end">("start");
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);
  const [dateWarning, setDateWarning] = useState("");
  const [blockedRanges, setBlockedRanges] = useState<ExistingLeaveRange[]>([]);
  const [loadingRanges, setLoadingRanges] = useState(false);

  const getLeaveLimit = (leaveType = formData.leaveType) => {
    return leaveTypes.find((item) => item.key === leaveType)?.limit || 6;
  };

  const getTomorrow = () => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + 1);
    return date;
  };

  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const parseDate = (dateString: string) => {
    const clean = String(dateString).split("T")[0];
    const [year, month, day] = clean.split("-").map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
  };

  const addDays = (date: Date, days: number) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  const getMaximumEndDate = (
    startDate: string,
    leaveType = formData.leaveType
  ) => {
    if (!startDate) return undefined;
    const limit = getLeaveLimit(leaveType);
    return addDays(parseDate(startDate), limit - 1);
  };

  const fetchExistingLeaves = useCallback(async () => {
    try {
      setLoadingRanges(true);
      const token = await AsyncStorage.getItem("token");
      if (!token) return;

      const endpoint = employeeId
        ? `${API_URL}/leave/all/${employeeId}`
        : `${API_URL}/leave`;

      let res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 403 && employeeId) {
        res = await fetch(`${API_URL}/leave`, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }

      if (!res.ok) return;
      const payload = await res.json();
      const list: any[] = Array.isArray(payload)
        ? payload
        : payload?.data || payload?.leaves || payload?.data?.leaves || [];

      const activeRanges: ExistingLeaveRange[] = list
        .filter((item) => {
          const st = String(item?.status || "pending").toLowerCase();
          return st === "pending" || st === "approved";
        })
        .map((item) => ({
          startDate: formatDate(parseDate(item.startDate)),
          endDate: formatDate(parseDate(item.endDate)),
          status: String(item.status || "pending").toLowerCase(),
        }));

      setBlockedRanges(activeRanges);
    } catch {
      // Ignore range fetch errors; backend 409 guard still protects
    } finally {
      setLoadingRanges(false);
    }
  }, [employeeId]);

  useEffect(() => {
    fetchExistingLeaves();
  }, [fetchExistingLeaves]);

  const findConflictingRange = useCallback(
    (startStr: string, endStr?: string): ExistingLeaveRange | null => {
      if (!startStr) return null;
      const rangeStart = endStr ? (startStr <= endStr ? startStr : endStr) : startStr;
      const rangeEnd = endStr ? (startStr <= endStr ? endStr : startStr) : startStr;

      for (const r of blockedRanges) {
        if (rangeStart <= r.endDate && rangeEnd >= r.startDate) {
          return r;
        }
      }
      return null;
    },
    [blockedRanges]
  );

  const getMinimumDate = () => {
    if (pickerMode === "end" && formData.startDate) {
      return parseDate(formData.startDate);
    }
    return getTomorrow();
  };

  const getMaximumDate = () => {
    if (pickerMode === "end" && formData.startDate) {
      return getMaximumEndDate(formData.startDate);
    }
    return undefined;
  };

  const openDatePicker = (mode: "start" | "end") => {
    if (!formData.leaveType) {
      Alert.alert(
        "Select Leave Type",
        "Please select a leave type first before choosing dates."
      );
      return;
    }

    if (mode === "end" && !formData.startDate) {
      Alert.alert("Select Start Date", "Please select your start date first.");
      return;
    }

    setPickerMode(mode);
    setDateWarning("");

    const minimumDate =
      mode === "start" ? getTomorrow() : parseDate(formData.startDate);
    const maximumDate =
      mode === "end" ? getMaximumEndDate(formData.startDate) : undefined;
    const selectedDate =
      mode === "start" ? formData.startDate : formData.endDate;

    let initialDate = selectedDate ? parseDate(selectedDate) : minimumDate;
    if (initialDate < minimumDate) initialDate = minimumDate;
    if (maximumDate && initialDate > maximumDate) initialDate = maximumDate;

    setTempDate(initialDate);
    setShowPicker(true);
  };

  const updateSelectedDate = (date: Date) => {
    const formatted = formatDate(date);
    const field = pickerMode === "start" ? "startDate" : "endDate";
    const tomorrowString = formatDate(getTomorrow());

    if (formatted < tomorrowString) {
      Alert.alert("Invalid Date", "Please select a date from tomorrow onwards.");
      return false;
    }

    if (field === "startDate") {
      const conflict = findConflictingRange(formatted);
      if (conflict) {
        const msg = `Select another date. You already have a ${conflict.status} leave (${conflict.startDate} to ${conflict.endDate}). Only rejected dates can be re-selected.`;
        setDateWarning(msg);
        Alert.alert("Date Unavailable", msg);
        return false;
      }

      const maximumEnd = formatDate(getMaximumEndDate(formatted)!);
      if (
        formData.endDate &&
        (formData.endDate < formatted || formData.endDate > maximumEnd)
      ) {
        setFormData((prev) => ({ ...prev, startDate: formatted, endDate: "" }));
        setErrors((prev) => ({ ...prev, startDate: "", endDate: "" }));
        setDateWarning("");
        return true;
      }
    }

    if (field === "endDate") {
      if (!formData.startDate) {
        Alert.alert("Error", "Please select start date first.");
        return false;
      }

      const maximumEnd = formatDate(getMaximumEndDate(formData.startDate)!);
      if (formatted < formData.startDate) {
        Alert.alert("Invalid Date", "End date cannot be before start date.");
        return false;
      }
      if (formatted > maximumEnd) {
        setDateWarning(
          `Maximum ${getLeaveLimit()} days allowed for ${
            leaveTypes.find((item) => item.key === formData.leaveType)?.label
          }. Please select an earlier date.`
        );
        return false;
      }

      const conflict = findConflictingRange(formData.startDate, formatted);
      if (conflict) {
        const msg = `Select another date. Overlapping ${conflict.status} leave exists (${conflict.startDate} to ${conflict.endDate}).`;
        setDateWarning(msg);
        Alert.alert("Date Unavailable", msg);
        return false;
      }
    }

    setFormData((prev) => ({ ...prev, [field]: formatted }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
    setDateWarning("");
    return true;
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      if (event.type === "set" && selectedDate) {
        const updated = updateSelectedDate(selectedDate);
        if (!updated && !dateWarning) {
          Alert.alert(
            "Leave Duration Exceeded",
            `Maximum ${getLeaveLimit()} days allowed for the selected leave type.`
          );
        }
      }
      setShowPicker(false);
      return;
    }

    if (selectedDate) {
      if (pickerMode === "end" && formData.startDate) {
        const maximumDate = getMaximumEndDate(formData.startDate);
        if (maximumDate && selectedDate > maximumDate) {
          setDateWarning(
            `Maximum ${getLeaveLimit()} days allowed. Please select a date within the allowed range.`
          );
          return;
        }
        if (selectedDate < parseDate(formData.startDate)) {
          setDateWarning("End date cannot be before start date.");
          return;
        }
      }
      setDateWarning("");
      setTempDate(selectedDate);
    }
  };

  const confirmIOSDate = () => {
    if (updateSelectedDate(tempDate)) {
      setShowPicker(false);
    }
  };

  const cancelDatePicker = () => {
    setShowPicker(false);
    setDateWarning("");
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === "leaveType") {
      let updatedEndDate = formData.endDate;
      if (formData.startDate && formData.endDate) {
        const maximumEnd = formatDate(getMaximumEndDate(formData.startDate, value)!);
        if (formData.endDate > maximumEnd) {
          updatedEndDate = "";
        }
      }
      setFormData((prev) => ({ ...prev, leaveType: value, endDate: updatedEndDate }));
      setErrors((prev) => ({ ...prev, endDate: "" }));
      setDateWarning("");
      return;
    }

    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field as keyof typeof errors]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validateForm = () => {
    let valid = true;
    const newErrors = { startDate: "", endDate: "", reason: "" };
    const tomorrowString = formatDate(getTomorrow());

    if (!formData.leaveType) {
      Alert.alert("Select Leave Type", "Please select a leave type.");
      return false;
    }

    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
      valid = false;
    } else if (formData.startDate < tomorrowString) {
      newErrors.startDate = "Select a date from tomorrow onwards";
      valid = false;
    }

    if (!formData.endDate) {
      newErrors.endDate = "End date is required";
      valid = false;
    }

    if (formData.startDate && formData.endDate) {
      const maximumEnd = formatDate(getMaximumEndDate(formData.startDate)!);
      if (formData.endDate < formData.startDate) {
        newErrors.endDate = "End date cannot be before start date";
        valid = false;
      } else if (formData.endDate > maximumEnd) {
        newErrors.endDate = `Maximum ${getLeaveLimit()} days allowed for this leave type`;
        valid = false;
      } else {
        const conflict = findConflictingRange(formData.startDate, formData.endDate);
        if (conflict) {
          const msg = `Select another date (${conflict.status} leave already exists).`;
          newErrors.startDate = msg;
          newErrors.endDate = msg;
          valid = false;
        }
      }
    }

    if (!formData.reason.trim()) {
      newErrors.reason = "Reason is required";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleFileUpload = () => {
    setFormData((prev) => ({ ...prev, attachment: "document.pdf" }));
  };

  const handleSubmit = async () => {
    if (loading) return;

    if (!employeeId) {
      Alert.alert("Error", "Employee ID not found. Please login again.");
      return;
    }

    if (!validateForm()) return;

    setLoading(true);
    try {
      const token = await AsyncStorage.getItem("token");
      if (!token) {
        Alert.alert("Error", "No authentication token found. Please login again.");
        return;
      }

      const response = await fetch(`${API_URL}/leave/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          employeeId,
          startDate: formData.startDate,
          endDate: formData.endDate,
          leaveType: formData.leaveType,
          reason: formData.reason,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 409 || data.code === "DUPLICATE_LEAVE") {
        Alert.alert(
          "Select Another Date",
          data.message ||
            "You already have a pending or approved leave for these dates. Only rejected dates can be selected again."
        );
        fetchExistingLeaves();
        return;
      }

      if (!response.ok || !data.success) {
        Alert.alert("Error", data.message || "Failed to submit leave application");
        return;
      }

      setFormData({
        startDate: "",
        endDate: "",
        leaveType: "",
        reason: "",
        attachment: null,
      });
      setErrors({ startDate: "", endDate: "", reason: "" });
      setDateWarning("");
      fetchExistingLeaves();

      Alert.alert(
        "Submitted",
        "Leave application submitted successfully!",
        [{ text: "OK", onPress: () => onSuccess?.() }],
        { cancelable: false }
      );
    } catch (error) {
      console.error("Submit error:", error);
      Alert.alert("Error", "Failed to submit leave application. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const displayDate = (date: string) => {
    if (!date) return "";
    return parseDate(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <ScrollView
      style={{
        width: "100%",
        backgroundColor: "#FAF8FF",
      }}
      contentContainerStyle={{ paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* Header Banner */}
      <View
        style={{
          backgroundColor: "#6D28D9",
          borderRadius: 20,
          padding: 18,
          marginBottom: 20,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Sparkles size={18} color="#EDE9FE" />
          <Text
            style={{
              color: "#EDE9FE",
              fontSize: 12,
              fontWeight: "700",
              letterSpacing: 0.6,
              textTransform: "uppercase",
            }}
          >
            Leave Request
          </Text>
        </View>
        <Text
          style={{
            fontSize: 22,
            fontWeight: "800",
            color: "#FFFFFF",
            marginTop: 6,
          }}
        >
          New Leave Application
        </Text>
        <Text style={{ color: "#DDD6FE", fontSize: 13, marginTop: 4 }}>
          Pending & approved dates are locked. Rejected dates can be re-selected.
        </Text>
      </View>

      {/* Leave Type */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 18,
          padding: 16,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: "#EDE9FE",
        }}
      >
        <Text
          style={{
            fontWeight: "700",
            color: "#3B0764",
            marginBottom: 12,
            fontSize: 15,
          }}
        >
          1. Select Leave Type
        </Text>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
          {leaveTypes.map(({ key, label, limit }) => {
            const active = formData.leaveType === key;
            return (
              <TouchableOpacity
                key={key}
                onPress={() => handleInputChange("leaveType", key)}
                activeOpacity={0.75}
                style={{
                  backgroundColor: active ? "#7C3AED" : "#F3E8FF",
                  paddingVertical: 10,
                  paddingHorizontal: 14,
                  borderRadius: 999,
                  borderWidth: 1,
                  borderColor: active ? "#6D28D9" : "#DDD6FE",
                }}
              >
                <Text
                  style={{
                    color: active ? "#FFFFFF" : "#5B21B6",
                    fontWeight: "700",
                    fontSize: 13,
                  }}
                >
                  {label} · {limit}d
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text
          style={{
            color: formData.leaveType ? "#6D28D9" : "#7C3AED",
            fontSize: 12,
            marginTop: 12,
            fontWeight: "600",
          }}
        >
          {formData.leaveType
            ? `Up to ${getLeaveLimit()} consecutive calendar days allowed.`
            : "Choose a leave type to unlock date selection."}
        </Text>
      </View>

      {/* Dates */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 18,
          padding: 16,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: "#EDE9FE",
        }}
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 12,
          }}
        >
          <Text style={{ fontWeight: "700", color: "#3B0764", fontSize: 15 }}>
            2. Select Dates
          </Text>
          {loadingRanges && <ActivityIndicator size="small" color="#7C3AED" />}
        </View>

        <View style={{ flexDirection: "row", gap: 10 }}>
          <TouchableOpacity
            onPress={() => openDatePicker("start")}
            activeOpacity={0.75}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1.2,
              borderColor: errors.startDate ? "#DC2626" : "#DDD6FE",
              borderRadius: 14,
              paddingVertical: 13,
              paddingHorizontal: 12,
              backgroundColor: formData.leaveType ? "#F5F3FF" : "#F3F4F6",
              opacity: formData.leaveType ? 1 : 0.65,
            }}
          >
            <Calendar size={18} color="#7C3AED" />
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                marginLeft: 8,
                color: formData.startDate ? "#2E1065" : "#8B5CF6",
                fontSize: 13,
                fontWeight: formData.startDate ? "700" : "500",
              }}
            >
              {formData.startDate ? displayDate(formData.startDate) : "Start Date"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openDatePicker("end")}
            activeOpacity={0.75}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1.2,
              borderColor: errors.endDate ? "#DC2626" : "#DDD6FE",
              borderRadius: 14,
              paddingVertical: 13,
              paddingHorizontal: 12,
              backgroundColor: formData.leaveType ? "#F5F3FF" : "#F3F4F6",
              opacity: formData.leaveType ? 1 : 0.65,
            }}
          >
            <Calendar size={18} color="#7C3AED" />
            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                marginLeft: 8,
                color: formData.endDate ? "#2E1065" : "#8B5CF6",
                fontSize: 13,
                fontWeight: formData.endDate ? "700" : "500",
              }}
            >
              {formData.endDate ? displayDate(formData.endDate) : "End Date"}
            </Text>
          </TouchableOpacity>
        </View>

        {errors.startDate ? (
          <Text style={{ color: "#DC2626", fontSize: 12, marginTop: 8, fontWeight: "600" }}>
            {errors.startDate}
          </Text>
        ) : null}
        {errors.endDate && errors.endDate !== errors.startDate ? (
          <Text style={{ color: "#DC2626", fontSize: 12, marginTop: 4, fontWeight: "600" }}>
            {errors.endDate}
          </Text>
        ) : null}

        {dateWarning ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "flex-start",
              gap: 8,
              backgroundColor: "#F5F3FF",
              borderColor: "#C4B5FD",
              borderWidth: 1,
              borderRadius: 12,
              padding: 12,
              marginTop: 12,
            }}
          >
            <AlertCircle size={17} color="#6D28D9" style={{ marginTop: 1 }} />
            <Text style={{ flex: 1, color: "#4C1D95", fontSize: 12, fontWeight: "600" }}>
              {dateWarning}
            </Text>
          </View>
        ) : null}

        {formData.startDate && formData.leaveType ? (
          <Text
            style={{
              color: "#6D28D9",
              fontSize: 12,
              marginTop: 10,
              fontWeight: "600",
            }}
          >
            Allowed window: {displayDate(formData.startDate)} –{" "}
            {displayDate(formatDate(getMaximumEndDate(formData.startDate)!))}
          </Text>
        ) : null}

        {blockedRanges.length > 0 && (
          <View style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: "#F3E8FF" }}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#6B21A8", marginBottom: 6 }}>
              RESERVED DATES (PENDING / APPROVED)
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {blockedRanges.slice(0, 4).map((r, i) => (
                <View
                  key={`${r.startDate}-${r.endDate}-${i}`}
                  style={{
                    backgroundColor: "#EDE9FE",
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "600", color: "#5B21B6" }}>
                    {r.startDate === r.endDate ? r.startDate : `${r.startDate} → ${r.endDate}`} ({r.status})
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* Reason */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 18,
          padding: 16,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: "#EDE9FE",
        }}
      >
        <Text style={{ fontWeight: "700", color: "#3B0764", marginBottom: 10, fontSize: 15 }}>
          3. Reason for Leave
        </Text>
        <TextInput
          multiline
          textAlignVertical="top"
          placeholder="Write a clear reason for your request..."
          placeholderTextColor="#A78BFA"
          value={formData.reason}
          onChangeText={(text) => handleInputChange("reason", text)}
          style={{
            borderWidth: 1.2,
            borderColor: errors.reason ? "#DC2626" : "#DDD6FE",
            borderRadius: 14,
            paddingHorizontal: 14,
            paddingVertical: 12,
            fontSize: 15,
            backgroundColor: "#FAF8FF",
            minHeight: 96,
            color: "#2E1065",
          }}
        />
        {errors.reason ? (
          <Text style={{ color: "#DC2626", fontSize: 12, marginTop: 6, fontWeight: "600" }}>
            {errors.reason}
          </Text>
        ) : null}
      </View>

      {/* Attachment */}
      <View
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: 18,
          padding: 16,
          marginBottom: 16,
          borderWidth: 1,
          borderColor: "#EDE9FE",
        }}
      >
        <Text style={{ fontWeight: "700", color: "#3B0764", marginBottom: 10, fontSize: 15 }}>
          4. Supporting Document
        </Text>
        <TouchableOpacity
          onPress={handleFileUpload}
          activeOpacity={0.75}
          style={{
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1.2,
            borderStyle: "dashed",
            borderColor: "#C4B5FD",
            borderRadius: 14,
            padding: 14,
            backgroundColor: "#F5F3FF",
          }}
        >
          {formData.attachment ? (
            <>
              <CheckCircle2 size={19} color="#6D28D9" />
              <Text style={{ marginLeft: 10, color: "#5B21B6", fontWeight: "700", fontSize: 14 }}>
                {formData.attachment}
              </Text>
            </>
          ) : (
            <>
              <Upload size={19} color="#7C3AED" />
              <Text style={{ marginLeft: 10, color: "#6D28D9", fontSize: 14, fontWeight: "500" }}>
                Attach prescription or supporting file
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Policy Note */}
      <View
        style={{
          backgroundColor: "#F3E8FF",
          borderRadius: 16,
          padding: 14,
          marginBottom: 20,
          borderLeftWidth: 4,
          borderLeftColor: "#7C3AED",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 }}>
          <FileText size={15} color="#6D28D9" />
          <Text style={{ fontWeight: "700", color: "#4C1D95", fontSize: 13 }}>
            Leave Policy Note
          </Text>
        </View>
        <Text style={{ color: "#5B21B6", fontSize: 12, lineHeight: 18 }}>
          Casual leave beyond 2 consecutive days requires a doctor&apos;s note.
        </Text>
      </View>

      {/* Submit */}
      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading}
        activeOpacity={0.85}
        style={{
          backgroundColor: loading ? "#A78BFA" : "#6D28D9",
          borderRadius: 16,
          paddingVertical: 16,
          alignItems: "center",
          shadowColor: "#5B21B6",
          shadowOpacity: 0.3,
          shadowRadius: 10,
          elevation: 5,
        }}
      >
        <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 16 }}>
          {loading ? "Submitting..." : "Submit Application"}
        </Text>
      </TouchableOpacity>

      {/* iOS Picker */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showPicker}
          transparent
          animationType="slide"
          statusBarTranslucent={false}
          onRequestClose={cancelDatePicker}
        >
          <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(46,16,101,0.35)" }}>
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                paddingHorizontal: 18,
                paddingTop: 16,
                paddingBottom: 32,
              }}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <TouchableOpacity onPress={cancelDatePicker}>
                  <Text style={{ color: "#7C3AED", fontSize: 15, fontWeight: "600" }}>Cancel</Text>
                </TouchableOpacity>
                <Text style={{ fontSize: 16, fontWeight: "800", color: "#3B0764" }}>
                  {pickerMode === "start" ? "Start Date" : "End Date"}
                </Text>
                <TouchableOpacity onPress={confirmIOSDate}>
                  <Text style={{ color: "#6D28D9", fontSize: 15, fontWeight: "800" }}>Done</Text>
                </TouchableOpacity>
              </View>

              <Text style={{ textAlign: "center", fontSize: 16, fontWeight: "700", color: "#4C1D95", marginBottom: 6 }}>
                {displayDate(formatDate(tempDate))}
              </Text>

              {dateWarning ? (
                <Text style={{ color: "#DC2626", textAlign: "center", fontSize: 12, marginBottom: 8, fontWeight: "600" }}>
                  {dateWarning}
                </Text>
              ) : null}

              <DateTimePicker
                value={tempDate}
                mode="date"
                display="spinner"
                onChange={onDateChange}
                minimumDate={getMinimumDate()}
                maximumDate={getMaximumDate()}
                themeVariant="light"
                textColor="#2E1065"
                style={{ height: 200, width: "100%", backgroundColor: "#FFFFFF" }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Picker */}
      {Platform.OS === "android" && showPicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display="calendar"
          onChange={onDateChange}
          minimumDate={getMinimumDate()}
          maximumDate={getMaximumDate()}
        />
      )}
    </ScrollView>
  );
};

export default NewLeaveApplication;