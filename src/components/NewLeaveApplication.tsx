import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Calendar, FileText, Upload } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const leaveTypes = [
  { key: "CL-CasualLeave", label: "Casual Leave" },
  { key: "SL-SickLeave", label: "Sick Leave" },
  { key: "EL-EarnedLeave", label: "Earned Leave" },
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
    leaveType: "CL-CasualLeave",
    reason: "",
    attachment: null as string | null,
  });

  const [errors, setErrors] = useState({
    startDate: "",
    endDate: "",
    reason: "",
  });

  // Date picker state
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<"start" | "end">("start");
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);

  // Format date to YYYY-MM-DD
  const formatDate = (date: Date) => {
    return date.toISOString().split("T")[0];
  };

  const openDatePicker = (mode: "start" | "end") => {
    setPickerMode(mode);
    const currentDate = formData[mode + "Date"]
      ? new Date(formData[mode + "Date"] as string)
      : new Date();
    setTempDate(currentDate);
    setShowPicker(true);
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    if (Platform.OS === "android") {
      setShowPicker(false);
    }
    if (selectedDate) {
      const formatted = formatDate(selectedDate);
      setFormData((prev) => ({
        ...prev,
        [pickerMode + "Date"]: formatted,
      }));
      if (errors[(pickerMode + "Date") as keyof typeof errors]) {
        setErrors((prev) => ({ ...prev, [pickerMode + "Date"]: "" }));
      }
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field as keyof typeof errors]) {
      setErrors({ ...errors, [field]: "" });
    }
  };

  const validateForm = () => {
    let valid = true;
    const newErrors = { startDate: "", endDate: "", reason: "" };

    if (!formData.startDate) {
      newErrors.startDate = "Start date is required";
      valid = false;
    }
    if (!formData.endDate) {
      newErrors.endDate = "End date is required";
      valid = false;
    }
    if (!formData.reason.trim()) {
      newErrors.reason = "Reason is required";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleFileUpload = () => {
    // Placeholder for file picker
    setFormData({ ...formData, attachment: "document.pdf" });
  };

  const handleSubmit = async () => {
    if (validateForm() && employeeId) {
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
        const response = await fetch("https://employ-trac.onrender.com/leave/submit", {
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

        const data = await response.json();
        if (data.success) {
          Alert.alert("Success", "Leave application submitted successfully!");
          setFormData({
            startDate: "",
            endDate: "",
            leaveType: "CL-CasualLeave",
            reason: "",
            attachment: null,
          });
        } else {
          Alert.alert(
            "Error",
            data.message || "Failed to submit leave application"
          );
        }
      } catch (error) {
        console.error("Submit error:", error);
        Alert.alert(
          "Error",
          "Failed to submit leave application. Please try again."
        );
      } finally {
        setLoading(false);
      }
    } else if (!employeeId) {
      Alert.alert("Error", "Employee ID not found. Please login again.");
    }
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
      }}
      showsVerticalScrollIndicator={false}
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
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: errors.startDate ? "#EF4444" : "#CBD5E1",
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 16,
              backgroundColor: "#F1F5F9",
            }}
          >
            <Calendar size={20} color="#64748B" />
            <Text
              style={{
                marginLeft: 10,
                color: formData.startDate ? "#0F172A" : "#94A3B8",
                fontSize: 16,
              }}
            >
              {formData.startDate || "Start Date"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => openDatePicker("end")}
            style={{
              flex: 1,
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: errors.endDate ? "#EF4444" : "#CBD5E1",
              borderRadius: 12,
              paddingVertical: 12,
              paddingHorizontal: 16,
              backgroundColor: "#F1F5F9",
            }}
          >
            <Calendar size={20} color="#64748B" />
            <Text
              style={{
                marginLeft: 10,
                color: formData.endDate ? "#0F172A" : "#94A3B8",
                fontSize: 16,
              }}
            >
              {formData.endDate || "End Date"}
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
      </View>

      {/* Leave Type */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Leave Type
        </Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
          {leaveTypes.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              onPress={() => handleInputChange("leaveType", key)}
              style={{
                backgroundColor:
                  formData.leaveType === key ? "#3B82F6" : "#E0E7FF",
                paddingVertical: 10,
                paddingHorizontal: 18,
                borderRadius: 24,
              }}
            >
              <Text
                style={{
                  color: formData.leaveType === key ? "#fff" : "#1E293B",
                  fontWeight: "600",
                  fontSize: 15,
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
        style={{
          backgroundColor: "#3B82F6",
          borderRadius: 16,
          paddingVertical: 16,
          alignItems: "center",
          shadowColor: "#2563EB",
          shadowOpacity: 0.4,
          shadowRadius: 8,
          elevation: 6,
        }}
      >
        <Text
          style={{
            color: "#fff",
            fontWeight: "700",
            fontSize: 18,
          }}
        >
          Submit Application
        </Text>
      </TouchableOpacity>

      {/* DateTimePicker Modal */}
      {showPicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange}
          minimumDate={new Date(2000, 0, 1)}
          maximumDate={new Date(2100, 11, 31)}
        />
      )}
    </ScrollView>
  );
};

export default NewLeaveApplication;
