
import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  ScrollView,
  Modal,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Calendar, FileText, Upload } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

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

interface NewLeaveApplicationProps {
  employeeId?: string | null;
}

const NewLeaveApplication: React.FC<NewLeaveApplicationProps> = ({
  employeeId,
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

  // Maximum leave days according to leave type
  const getLeaveLimit = (leaveType = formData.leaveType) => {
    return leaveTypes.find((item) => item.key === leaveType)?.limit || 6;
  };

  // Tomorrow: start date must be after today
  const getTomorrow = () => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() + 1);
    return date;
  };

  // Format local date as YYYY-MM-DD
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Parse date without UTC conversion
  const parseDate = (dateString: string) => {
    const [year, month, day] = dateString.split("-").map(Number);
    return new Date(year, month - 1, day, 12, 0, 0);
  };

  // Add calendar days
  const addDays = (date: Date, days: number) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  // Maximum allowed end date according to selected leave type
  const getMaximumEndDate = (
    startDate: string,
    leaveType = formData.leaveType
  ) => {
    if (!startDate) return undefined;

    const limit = getLeaveLimit(leaveType);

    // Inclusive duration: 6 days means start date + 5 days
    return addDays(parseDate(startDate), limit - 1);
  };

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

  // Open date picker only after leave type selection
  const openDatePicker = (mode: "start" | "end") => {
    if (!formData.leaveType) {
      Alert.alert(
        "Select Leave Type",
        "Please select your leave type before selecting dates."
      );
      return;
    }

    if (mode === "end" && !formData.startDate) {
      Alert.alert(
        "Select Start Date",
        "Please select your start date first."
      );
      return;
    }

    setPickerMode(mode);
    setDateWarning("");

    const minimumDate =
      mode === "start"
        ? getTomorrow()
        : parseDate(formData.startDate);

    const maximumDate =
      mode === "end"
        ? getMaximumEndDate(formData.startDate)
        : undefined;

    const selectedDate =
      mode === "start" ? formData.startDate : formData.endDate;

    let initialDate = selectedDate
      ? parseDate(selectedDate)
      : minimumDate;

    if (initialDate < minimumDate) {
      initialDate = minimumDate;
    }

    if (maximumDate && initialDate > maximumDate) {
      initialDate = maximumDate;
    }

    setTempDate(initialDate);
    setShowPicker(true);
  };

  const updateSelectedDate = (date: Date) => {
    const formatted = formatDate(date);
    const field = pickerMode === "start" ? "startDate" : "endDate";

    const tomorrowString = formatDate(getTomorrow());

    if (formatted < tomorrowString) {
      Alert.alert(
        "Invalid Date",
        "Please select a date from tomorrow onwards."
      );
      return false;
    }

    if (field === "endDate") {
      if (!formData.startDate) {
        Alert.alert("Error", "Please select start date first.");
        return false;
      }

      const maximumEnd = formatDate(
        getMaximumEndDate(formData.startDate)!
      );

      if (formatted < formData.startDate) {
        Alert.alert(
          "Invalid Date",
          "End date cannot be before start date."
        );
        return false;
      }

      if (formatted > maximumEnd) {
        setDateWarning(
          `Maximum ${getLeaveLimit()} days allowed for ${
            leaveTypes.find(
              (item) => item.key === formData.leaveType
            )?.label
          }. Please select an earlier date.`
        );
        return false;
      }
    }

    if (field === "startDate") {
      const maximumEnd = formatDate(
        getMaximumEndDate(formatted)!
      );

      if (
        formData.endDate &&
        (
          formData.endDate < formatted ||
          formData.endDate > maximumEnd
        )
      ) {
        setFormData((prev) => ({
          ...prev,
          startDate: formatted,
          endDate: "",
        }));

        setErrors((prev) => ({
          ...prev,
          startDate: "",
          endDate: "",
        }));

        setDateWarning("");
        return true;
      }
    }

    setFormData((prev) => ({
      ...prev,
      [field]: formatted,
    }));

    setErrors((prev) => ({
      ...prev,
      [field]: "",
    }));

    setDateWarning("");
    return true;
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      if (event.type === "set" && selectedDate) {
        const updated = updateSelectedDate(selectedDate);

        if (!updated) {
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
        const maximumEnd = formatDate(
          getMaximumEndDate(formData.startDate, value)!
        );

        if (formData.endDate > maximumEnd) {
          updatedEndDate = "";
        }
      }

      setFormData((prev) => ({
        ...prev,
        leaveType: value,
        endDate: updatedEndDate,
      }));

      setErrors((prev) => ({
        ...prev,
        endDate: "",
      }));

      setDateWarning("");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));

    if (errors[field as keyof typeof errors]) {
      setErrors((prev) => ({
        ...prev,
        [field]: "",
      }));
    }
  };

  const validateForm = () => {
    let valid = true;

    const newErrors = {
      startDate: "",
      endDate: "",
      reason: "",
    };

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
      const maximumEnd = formatDate(
        getMaximumEndDate(formData.startDate)!
      );

      if (formData.endDate < formData.startDate) {
        newErrors.endDate = "End date cannot be before start date";
        valid = false;
      } else if (formData.endDate > maximumEnd) {
        newErrors.endDate =
          `Maximum ${getLeaveLimit()} days allowed for this leave type`;
        valid = false;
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
    setFormData((prev) => ({
      ...prev,
      attachment: "document.pdf",
    }));
  };

  const handleSubmit = async () => {
    if (loading) return;

    if (!employeeId) {
      Alert.alert(
        "Error",
        "Employee ID not found. Please login again."
      );
      return;
    }

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      const token = await AsyncStorage.getItem("token");

      if (!token) {
        Alert.alert(
          "Error",
          "No authentication token found. Please login again."
        );
        return;
      }

      const response = await fetch(
        "https://employ-trac.onrender.com/leave/submit",
        {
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
        }
      );

      const data = await response.json().catch(() => ({}));

      if (
        response.status === 409 ||
        data.code === "DUPLICATE_LEAVE"
      ) {
        Alert.alert(
          "Duplicate Leave",
          data.message ||
            "You already have a pending or approved leave application for these dates."
        );
        return;
      }

      if (!response.ok || !data.success) {
        Alert.alert(
          "Error",
          data.message || "Failed to submit leave application"
        );
        return;
      }

      Alert.alert(
        "Success",
        "Leave application submitted successfully!"
      );

      setFormData({
        startDate: "",
        endDate: "",
        leaveType: "",
        reason: "",
        attachment: null,
      });

      setErrors({
        startDate: "",
        endDate: "",
        reason: "",
      });

      setDateWarning("");
    } catch (error) {
      console.error("Submit error:", error);

      Alert.alert(
        "Error",
        "Failed to submit leave application. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const displayDate = (date: string) => {
    if (!date) return "";

    const parsed = parseDate(date);

    return parsed.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <ScrollView
      style={{
        paddingTop: 0,
        paddingHorizontal: 2,
        paddingBottom: 2,
        shadowColor: "#000",
        shadowOpacity: 0.1,
        width: "100%",
        backgroundColor: "#FFFFFF",
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text
        style={{
          fontSize: 24,
          fontWeight: "700",
          color: "#1E293B",
          marginBottom: 20,
        }}
      >
        New Leave Application
      </Text>

      {/* Leave Type - Select First */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Select Leave Type
        </Text>

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {leaveTypes.map(({ key, label, limit }) => (
            <TouchableOpacity
              key={key}
              onPress={() => handleInputChange("leaveType", key)}
              activeOpacity={0.7}
              style={{
                backgroundColor:
                  formData.leaveType === key ? "#6B46FF" : "#E0E7FF",
                paddingVertical: 10,
                paddingHorizontal: 18,
                borderRadius: 24,
                borderWidth: 1,
                borderColor:
                  formData.leaveType === key ? "#6B46FF" : "#CBD5E1",
              }}
            >
              <Text
                style={{
                  color: formData.leaveType === key ? "#FFFFFF" : "#1E293B",
                  fontWeight: "600",
                  fontSize: 15,
                }}
              >
                {label} ({limit} days)
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {formData.leaveType ? (
          <Text
            style={{
              color: "#6B46FF",
              fontSize: 13,
              marginTop: 10,
              fontWeight: "600",
            }}
          >
            Maximum {getLeaveLimit()} consecutive calendar days allowed.
          </Text>
        ) : (
          <Text
            style={{
              color: "#64748B",
              fontSize: 13,
              marginTop: 8,
            }}
          >
            Select a leave type first to enable date selection.
          </Text>
        )}
      </View>

      {/* Date Selection */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Select Dates
        </Text>

        <View style={{ flexDirection: "row", gap: 12 }}>
          <TouchableOpacity
            onPress={() => openDatePicker("start")}
            activeOpacity={0.7}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: errors.startDate ? "#EF4444" : "#CBD5E1",
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 12,
              backgroundColor: formData.leaveType ? "#F1F5F9" : "#E5E7EB",
              opacity: formData.leaveType ? 1 : 0.6,
            }}
          >
            <Calendar size={20} color="#64748B" />

            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                marginLeft: 8,
                color: formData.startDate ? "#0F172A" : "#94A3B8",
                fontSize: 14,
              }}
            >
              {formData.startDate
                ? displayDate(formData.startDate)
                : "Start Date"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openDatePicker("end")}
            activeOpacity={0.7}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: errors.endDate ? "#EF4444" : "#CBD5E1",
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 12,
              backgroundColor: formData.leaveType ? "#F1F5F9" : "#E5E7EB",
              opacity: formData.leaveType ? 1 : 0.6,
            }}
          >
            <Calendar size={20} color="#64748B" />

            <Text
              numberOfLines={1}
              style={{
                flex: 1,
                marginLeft: 8,
                color: formData.endDate ? "#0F172A" : "#94A3B8",
                fontSize: 14,
              }}
            >
              {formData.endDate
                ? displayDate(formData.endDate)
                : "End Date"}
            </Text>
          </TouchableOpacity>
        </View>

        {errors.startDate ? (
          <Text style={{ color: "#EF4444", marginTop: 6 }}>
            {errors.startDate}
          </Text>
        ) : null}

        {errors.endDate ? (
          <Text style={{ color: "#EF4444", marginTop: 6 }}>
            {errors.endDate}
          </Text>
        ) : null}

        {dateWarning ? (
          <View
            style={{
              backgroundColor: "#FFF7ED",
              borderColor: "#FDBA74",
              borderWidth: 1,
              borderRadius: 10,
              padding: 10,
              marginTop: 10,
            }}
          >
            <Text
              style={{
                color: "#C2410C",
                fontSize: 13,
                fontWeight: "600",
              }}
            >
              {dateWarning}
            </Text>
          </View>
        ) : null}

        {formData.startDate && formData.leaveType ? (
          <Text
            style={{
              color: "#6B46FF",
              fontSize: 13,
              marginTop: 8,
              fontWeight: "600",
            }}
          >
            Allowed date range: {displayDate(formData.startDate)} to{" "}
            {displayDate(
              formatDate(
                getMaximumEndDate(formData.startDate)!
              )
            )}
          </Text>
        ) : null}
      </View>

      {/* Reason */}
      <View style={{ marginBottom: 24 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Reason for Leave
        </Text>

        <TextInput
          multiline
          textAlignVertical="top"
          placeholder="Please provide a detailed reason for your leave..."
          value={formData.reason}
          onChangeText={(text) => handleInputChange("reason", text)}
          style={{
            borderWidth: 1,
            borderColor: errors.reason ? "#EF4444" : "#CBD5E1",
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            fontSize: 16,
            backgroundColor: "#F9FAFB",
            minHeight: 100,
            color: "#334155",
          }}
        />

        {errors.reason ? (
          <Text style={{ color: "#EF4444", marginTop: 6 }}>
            {errors.reason}
          </Text>
        ) : null}
      </View>

      {/* Detailed Insights */}
      <View
        style={{
          backgroundColor: "#F1F5F9",
          borderRadius: 16,
          padding: 16,
          marginBottom: 24,
        }}
      >
        <Text
          style={{
            fontWeight: "700",
            color: "#1E293B",
            marginBottom: 10,
            fontSize: 18,
          }}
        >
          Detailed Insights
        </Text>

        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 6,
            fontSize: 16,
          }}
        >
          Doctor's prescription
        </Text>

        <Text style={{ color: "#475569", marginBottom: 12, fontSize: 15 }}>
          When you take casual leave more than 2 days in a row, it requires a
          Doctor's prescription.
        </Text>

        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 6,
            fontSize: 16,
          }}
        >
          Recommendations
        </Text>

        <Text style={{ color: "#475569", fontSize: 15 }}>
          Consider scheduling important meetings on Thursdays for maximum
          participation. Investigate weekend attendance patterns for potential
          overtime compensation.
        </Text>
      </View>

      {/* Attachment */}
      <View style={{ marginBottom: 32 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Supporting Documents
        </Text>

        <TouchableOpacity
          onPress={handleFileUpload}
          style={{
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1,
            borderStyle: "dashed",
            borderColor: "#CBD5E1",
            borderRadius: 12,
            padding: 16,
            backgroundColor: "#F9FAFB",
          }}
        >
          {formData.attachment ? (
            <>
              <FileText size={20} color="#3B82F6" />
              <Text
                style={{
                  marginLeft: 12,
                  color: "#2563EB",
                  fontWeight: "600",
                  fontSize: 16,
                }}
              >
                {formData.attachment}
              </Text>
            </>
          ) : (
            <>
              <Upload size={20} color="#64748B" />
              <Text
                style={{
                  marginLeft: 12,
                  color: "#64748B",
                  fontSize: 16,
                }}
              >
                Upload supporting document
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Submit Button */}
      <TouchableOpacity
        onPress={handleSubmit}
        disabled={loading}
        style={{
          backgroundColor: loading ? "#A78BFA" : "#6B46FF",
          borderRadius: 16,
          paddingVertical: 16,
          alignItems: "center",
          shadowColor: "#6B46FF",
          shadowOpacity: 0.4,
          shadowRadius: 8,
          elevation: 6,
          marginBottom: 20,
        }}
      >
        <Text
          style={{
            color: "#FFFFFF",
            fontWeight: "700",
            fontSize: 18,
          }}
        >
          {loading ? "Submitting..." : "Submit Application"}
        </Text>
      </TouchableOpacity>

      {/* iOS Date Picker */}
      {Platform.OS === "ios" && (
        <Modal
          visible={showPicker}
          transparent
          animationType="slide"
          statusBarTranslucent={false}
          onRequestClose={cancelDatePicker}
        >
          <View
            style={{
              flex: 1,
              justifyContent: "flex-end",
              backgroundColor: "rgba(0,0,0,0.25)",
            }}
          >
            <View
              style={{
                backgroundColor: "#FFFFFF",
                borderTopLeftRadius: 20,
                borderTopRightRadius: 20,
                paddingHorizontal: 16,
                paddingTop: 16,
                paddingBottom: 30,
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
                <TouchableOpacity onPress={cancelDatePicker}>
                  <Text style={{ color: "#DC2626", fontSize: 16 }}>
                    Cancel
                  </Text>
                </TouchableOpacity>

                <Text
                  style={{
                    fontSize: 16,
                    fontWeight: "700",
                    color: "#1E293B",
                  }}
                >
                  {pickerMode === "start" ? "Start Date" : "End Date"}
                </Text>

                <TouchableOpacity onPress={confirmIOSDate}>
                  <Text
                    style={{
                      color: "#6B46FF",
                      fontSize: 16,
                      fontWeight: "700",
                    }}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>

              <Text
                style={{
                  textAlign: "center",
                  fontSize: 17,
                  fontWeight: "700",
                  color: "#1E293B",
                  marginBottom: 6,
                }}
              >
                {displayDate(formatDate(tempDate))}
              </Text>

              {dateWarning ? (
                <Text
                  style={{
                    color: "#C2410C",
                    textAlign: "center",
                    fontSize: 13,
                    marginBottom: 8,
                    fontWeight: "600",
                  }}
                >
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
                textColor="#1E293B"
                style={{
                  height: 200,
                  width: "100%",
                  backgroundColor: "#FFFFFF",
                }}
              />
            </View>
          </View>
        </Modal>
      )}

      {/* Android Date Picker */}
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
