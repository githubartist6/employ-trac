import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  Platform,
  ScrollView,
  Alert,
} from "react-native";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Calendar, X } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import SuccessModal from "./SuccessModal";

interface FormData {
  title: string;
  description: string;
  priority: string;
  dueDate: string;
}

interface AddTaskProps {
  onClose: () => void;
  onSubmit: () => void;
  selectedEmployeeIds?: string[];
}

const priorities = [
  { key: "Low", label: "Low" },
  { key: "Medium", label: "Medium" },
  { key: "High", label: "High" },
];

const AddTask: React.FC<AddTaskProps> =({
  onClose,
  onSubmit,
  selectedEmployeeIds = [],
}) => {
  const [formData, setFormData] = useState<FormData>({
    title: "",
    description: "",
    priority: "Medium",
    dueDate: "",
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPicker, setShowPicker] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const formatDate = (date: Date) => {
    return date.toISOString().split("T")[0];
  };

  const openDatePicker = () => {
    const currentDate = formData.dueDate
      ? new Date(formData.dueDate)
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
      setFormData((prev) => ({ ...prev, dueDate: formatted }));
      if (errors.dueDate) {
        setErrors((prev) => ({ ...prev, dueDate: "" }));
      }
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setFormData({ ...formData, [field]: value });
    if (errors[field]) {
      setErrors({ ...errors, [field]: "" });
    }
  };

  const validateForm = () => {
    let valid = true;
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = "Title is required";
      valid = false;
    }

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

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

      const submitData = {
        title: formData.title,
        description: formData.description || null,
        priority: formData.priority,
        dueDate: formData.dueDate || null,
      };

      const response = await fetch("https://employ-trac.onrender.com/tasks", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(submitData),
      });

      const data = await response.json();

      if (data.success) {
        // Alert.alert("Success", "Task created successfully!");
        // onSubmit(); // Refresh the list
        // onClose(); // Close the modal
        setShowSuccessModal(true);
      } else {
        Alert.alert("Error", data.message || "Failed to create task");
      }
    } catch (error) {
      console.error("Error creating task:", error);
      Alert.alert(
        "Error",
        "Failed to create task. Please check your connection."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, padding: 20, backgroundColor: "#F7F7F7" }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: "bold", color: "#1E293B" }}>
          Create New Task
        </Text>
        <TouchableOpacity onPress={onClose} style={{ padding: 8 }}>
          <X size={24} color="#64748B" />
        </TouchableOpacity>
      </View>

      {/* Title */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Title *
        </Text>
        <TextInput
          placeholder="Enter task title"
          value={formData.title}
          onChangeText={(text) => handleInputChange("title", text)}
          style={{
            borderWidth: 1,
            borderColor: errors.title ? "#EF4444" : "#CBD5E1",
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            fontSize: 16,
            backgroundColor: "#F9FAFB",
            color: "#334155",
          }}
        />
        {errors.title ? (
          <Text style={{ color: "#EF4444", marginTop: 6 }}>{errors.title}</Text>
        ) : null}
      </View>

      {/* Description */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Description
        </Text>
        <TextInput
          multiline
          textAlignVertical="top"
          placeholder="Enter task description"
          value={formData.description}
          onChangeText={(text) => handleInputChange("description", text)}
          style={{
            borderWidth: 1,
            borderColor: "#CBD5E1",
            borderRadius: 12,
            paddingHorizontal: 16,
            paddingVertical: 14,
            fontSize: 16,
            backgroundColor: "#F9FAFB",
            minHeight: 100,
            color: "#334155",
          }}
        />
      </View>

      {/* Priority */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Priority
        </Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {priorities.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              onPress={() => handleInputChange("priority", key)}
              style={{
                backgroundColor:
                  formData.priority === key ? "#3B82F6" : "#E0E7FF",
                paddingVertical: 10,
                paddingHorizontal: 18,
                borderRadius: 24,
              }}
            >
              <Text
                style={{
                  color: formData.priority === key ? "#fff" : "#1E293B",
                  fontWeight: "600",
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <SuccessModal
        visible={showSuccessModal}
        onClose={() => setShowSuccessModal(false)}
        onViewTasks={() => {
          setShowSuccessModal(false);
          onSubmit();
          onClose();
        }}
      />

      {/* Due Date */}
      <View style={{ marginBottom: 32 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Due Date (Optional)
        </Text>

        <TouchableOpacity
          onPress={openDatePicker}
          style={{
            flexDirection: "row",
            alignItems: "center",
            borderWidth: 1,
            borderColor: "#CBD5E1",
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
              color: formData.dueDate ? "#0F172A" : "#94A3B8",
              fontSize: 16,
            }}
          >
            {formData.dueDate || "Select due date"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Buttons */}
      <View style={{ flexDirection: "row", gap: 12, marginBottom: 20 }}>
        <TouchableOpacity
          onPress={onClose}
          style={{
            flex: 1,
            backgroundColor: "#E0E7FF",
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: "center",
          }}
        >
          <Text style={{ color: "#1E293B", fontWeight: "700", fontSize: 18 }}>
            Cancel
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={loading}
          style={{
            flex: 1,
            backgroundColor: loading ? "#9CA3AF" : "#3B82F6",
            borderRadius: 16,
            paddingVertical: 16,
            alignItems: "center",
            shadowColor: "#2563EB",
            shadowOpacity: 0.4,
            shadowRadius: 8,
            elevation: 6,
          }}
        >
          <Text style={{ color: "#fff", fontWeight: "700", fontSize: 18 }}>
            {loading ? "Creating..." : "Create Task"}
          </Text>
        </TouchableOpacity>
      </View>

      {/* DateTimePicker */}
      {showPicker && (
        <DateTimePicker
          value={tempDate}
          mode="date"
          display={Platform.OS === "ios" ? "spinner" : "default"}
          onChange={onDateChange}
          minimumDate={new Date()}
          maximumDate={new Date(2100, 11, 31)}
        />
      )}
    </ScrollView>
  );
};

export default AddTask;
