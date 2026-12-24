import React, { useState, useEffect } from "react";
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
import { Calendar, Upload, FileText } from "lucide-react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

interface FormData {
  reimburseType: string;
  title: string;
  purpose: string;
  startDate: string;
  endDate: string;
  client: string;
  mode: string;
  ticketAmount: string;
  ticketReceipt: string | null;
  lodgingYesNo: string;
  lodgingLocation: string;
  hotelName: string;
  lodgingAmount: string;
  lodgingReceipt: string | null;
  foodYesNo: string;
  foodAmount: string;
  foodReceipt: string | null;
  grandTotal: string;
  location: string;
  lodging: string;
  food: string;
  localConveyance: string;
  totalAmount: string;
  vehicleType: string;
  vehicleFareAmount: string;
  description: string;
  travelReceipt: string | null;
  [key: string]: string | null;
}

interface AddReimbursementProps {
  onClose: () => void;
  onSubmit: () => void;
}

const reimburseTypes = [
  { key: "Tour", label: "Tour" },
  { key: "LocalTravel", label: "Local-Travel" },
];

const clients = [
  { key: "Client A", label: "Client A" },
  { key: "Client B", label: "Client B" },
  { key: "Client C", label: "Client C" },
  { key: "None", label: "None" },
];

const vehicleTypes = [
  { key: "Cab", label: "Cab" },
  { key: "Auto", label: "Auto" },
  { key: "Bike", label: "Bike" },
  { key: "Own", label: "Own" },
];

const AddReimbursement: React.FC<AddReimbursementProps> = ({
  onClose,
  onSubmit,
}) => {
  const [formData, setFormData] = useState<FormData>({
    reimburseType: "Tour",
    title: "",
    purpose: "",
    startDate: "",
    endDate: "",
    client: "Client A",
    mode: "",
    ticketAmount: "",
    ticketReceipt: null,
    lodgingYesNo: "no",
    lodgingLocation: "",
    hotelName: "",
    lodgingAmount: "",
    lodgingReceipt: null,
    foodYesNo: "no",
    foodAmount: "",
    foodReceipt: null,
    grandTotal: "",
    location: "",
    lodging: "",
    food: "",
    localConveyance: "",
    totalAmount: "",
    vehicleType: "",
    vehicleFareAmount: "",
    description: "",
    travelReceipt: null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [showPicker, setShowPicker] = useState(false);
  const [pickerMode, setPickerMode] = useState<"start" | "end">("start");
  const [tempDate, setTempDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (formData.reimburseType === "Tour") {
      const ticket = parseFloat(formData.ticketAmount) || 0;
      const lodging = parseFloat(formData.lodgingAmount) || 0;
      const food = parseFloat(formData.foodAmount) || 0;
      const total = ticket + lodging + food;
      setFormData((prev) => ({ ...prev, grandTotal: total.toString() }));
    } else if (formData.reimburseType === "LocalTravel") {
      const fare = parseFloat(formData.vehicleFareAmount) || 0;
      const food =
        formData.foodYesNo === "yes" ? parseFloat(formData.foodAmount) || 0 : 0;
      const total = fare + food;
      setFormData((prev) => ({ ...prev, grandTotal: total.toString() }));
    }
  }, [
    formData.ticketAmount,
    formData.lodgingAmount,
    formData.foodAmount,
    formData.foodYesNo,
    formData.vehicleFareAmount,
    formData.reimburseType,
  ]);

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
      if (errors[pickerMode + "Date"]) {
        setErrors((prev) => ({ ...prev, [pickerMode + "Date"]: "" }));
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
    if (!formData.client) {
      newErrors.client = "Client is required";
      valid = false;
    }

    // For Tour reimbursements, check if grandTotal has a valid amount
    if (formData.reimburseType === "Tour") {
      if (
        !formData.grandTotal ||
        isNaN(Number(formData.grandTotal)) ||
        Number(formData.grandTotal) <= 0
      ) {
        newErrors.totalAmount =
          "Valid total amount is required (calculated from expenses)";
        valid = false;
      }
    } else if (formData.reimburseType === "LocalTravel") {
      // For LocalTravel, check the calculated grandTotal
      if (
        !formData.grandTotal ||
        isNaN(Number(formData.grandTotal)) ||
        Number(formData.grandTotal) <= 0
      ) {
        newErrors.totalAmount =
          "Valid total amount is required (calculated from food expenses)";
        valid = false;
      }
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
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

      let submitData: any = {
        reimburseType: formData.reimburseType,
        title: formData.title,
        client: formData.client,
        description: formData.description,
      };

      if (formData.reimburseType === "Tour") {
        submitData = {
          ...submitData,
          purpose: formData.purpose || null,
          startDate: formData.startDate || null,
          endDate: formData.endDate || null,
          mode: formData.mode || null,
          ticketAmount: formData.ticketAmount
            ? Number(formData.ticketAmount)
            : null,
          lodgingYesNo: formData.lodgingYesNo,
          lodgingLocation: formData.lodgingLocation || null,
          hotelName: formData.hotelName || null,
          lodgingAmount: formData.lodgingAmount
            ? Number(formData.lodgingAmount)
            : null,
          foodYesNo: formData.foodYesNo,
          foodAmount: formData.foodAmount ? Number(formData.foodAmount) : null,
          grandTotal: formData.grandTotal ? Number(formData.grandTotal) : null,
          totalAmount: Number(formData.grandTotal),
          travelReceipt: formData.ticketReceipt,
          lodgingReceipt: formData.lodgingReceipt,
          foodReceipt: formData.foodReceipt,
        };
      } else {
        // LocalTravel
        submitData = {
          ...submitData,
          purpose: formData.purpose || null,
          startDate: formData.startDate || null,
          client: formData.client || null,
          location: formData.location || null,
          vehicleType: formData.vehicleType || null,
          vehicleFareAmount: formData.vehicleFareAmount
            ? Number(formData.vehicleFareAmount)
            : null,
          foodYesNo: formData.foodYesNo,
          foodAmount: formData.foodAmount ? Number(formData.foodAmount) : null,
          grandTotal: formData.grandTotal ? Number(formData.grandTotal) : null,
          totalAmount: Number(formData.grandTotal),
          foodReceipt: formData.foodReceipt,
        };
      }

      console.log("Submitting data:", submitData); // Debug log

      const response = await fetch(
        "https://employ-trac.onrender.com/reimburse/submit",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(submitData),
        }
      );

      const data = await response.json();
      console.log("Response:", data); // Debug log

      if (data.success) {
        Alert.alert("Success", "Reimbursement submitted successfully!");
        onSubmit(); // Refresh the list
        onClose(); // Close the modal
      } else {
        Alert.alert("Error", data.message || "Failed to submit reimbursement");
      }
    } catch (error) {
      console.error("Error submitting reimbursement:", error);
      Alert.alert(
        "Error",
        "Failed to submit reimbursement. Please check your connection."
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
      <Text
        style={{
          fontSize: 24,
          fontWeight: "bold",
          color: "#1E293B",
          marginBottom: 20,
        }}
      >
        New Reimbursement
      </Text>

      {/* Reimburse Type */}
      <View style={{ marginBottom: 20 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Reimbursement Type
        </Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {reimburseTypes.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              onPress={() => handleInputChange("reimburseType", key)}
              style={{
                backgroundColor:
                  formData.reimburseType === key ? "#3B82F6" : "#E0E7FF",
                paddingVertical: 10,
                paddingHorizontal: 18,
                borderRadius: 24,
              }}
            >
              <Text
                style={{
                  color: formData.reimburseType === key ? "#fff" : "#1E293B",
                  fontWeight: "600",
                }}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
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
          Title
        </Text>
        <TextInput
          placeholder="Enter reimbursement title"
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

      {formData.reimburseType === "Tour" ? (
        <>
          {/* Purpose */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Purpose
            </Text>
            <TextInput
              placeholder="Enter purpose"
              value={formData.purpose}
              onChangeText={(text) => handleInputChange("purpose", text)}
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
          </View>

          {/* Dates */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Dates
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                onPress={() => openDatePicker("start")}
                style={{
                  flex: 1,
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
                    color: formData.endDate ? "#0F172A" : "#94A3B8",
                    fontSize: 16,
                  }}
                >
                  {formData.endDate || "End Date"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Client */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Client
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {clients.map(({ key, label }) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => handleInputChange("client", key)}
                  style={{
                    backgroundColor:
                      formData.client === key ? "#3B82F6" : "#E0E7FF",
                    paddingVertical: 10,
                    paddingHorizontal: 18,
                    borderRadius: 24,
                  }}
                >
                  <Text
                    style={{
                      color: formData.client === key ? "#fff" : "#1E293B",
                      fontWeight: "600",
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.client ? (
              <Text style={{ color: "#EF4444", marginTop: 6 }}>
                {errors.client}
              </Text>
            ) : null}
          </View>

          {/* Mode */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Mode
            </Text>
            <TextInput
              placeholder="Enter mode (e.g., Flight, Train)"
              value={formData.mode}
              onChangeText={(text) => handleInputChange("mode", text)}
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
          </View>

          {/* Ticket Amount */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Ticket Amount
            </Text>
            <TextInput
              placeholder="Enter ticket amount"
              value={formData.ticketAmount}
              onChangeText={(text) => handleInputChange("ticketAmount", text)}
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
          </View>

          {/* Lodging Yes/No */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Lodging Required?
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                onPress={() => handleInputChange("lodgingYesNo", "yes")}
                style={{
                  backgroundColor:
                    formData.lodgingYesNo === "yes" ? "#3B82F6" : "#E0E7FF",
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    color: formData.lodgingYesNo === "yes" ? "#fff" : "#1E293B",
                    fontWeight: "600",
                  }}
                >
                  Yes
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleInputChange("lodgingYesNo", "no")}
                style={{
                  backgroundColor:
                    formData.lodgingYesNo === "no" ? "#3B82F6" : "#E0E7FF",
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    color: formData.lodgingYesNo === "no" ? "#fff" : "#1E293B",
                    fontWeight: "600",
                  }}
                >
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {formData.lodgingYesNo === "yes" && (
            <>
              {/* Lodging Location */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: 8,
                    fontSize: 16,
                  }}
                >
                  Lodging Location
                </Text>
                <TextInput
                  placeholder="Enter lodging location"
                  value={formData.lodgingLocation}
                  onChangeText={(text) =>
                    handleInputChange("lodgingLocation", text)
                  }
                  style={{
                    borderWidth: 1,
                    borderColor: "#CBD5E1",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    backgroundColor: "#F9FAFB",
                    color: "#334155",
                  }}
                />
              </View>

              {/* Hotel Name */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: 8,
                    fontSize: 16,
                  }}
                >
                  Hotel Name
                </Text>
                <TextInput
                  placeholder="Enter hotel name"
                  value={formData.hotelName}
                  onChangeText={(text) => handleInputChange("hotelName", text)}
                  style={{
                    borderWidth: 1,
                    borderColor: "#CBD5E1",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    backgroundColor: "#F9FAFB",
                    color: "#334155",
                  }}
                />
              </View>

              {/* Lodging Amount */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: 8,
                    fontSize: 16,
                  }}
                >
                  Lodging Amount
                </Text>
                <TextInput
                  placeholder="Enter lodging amount"
                  value={formData.lodgingAmount}
                  onChangeText={(text) =>
                    handleInputChange("lodgingAmount", text)
                  }
                  keyboardType="numeric"
                  style={{
                    borderWidth: 1,
                    borderColor: "#CBD5E1",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    backgroundColor: "#F9FAFB",
                    color: "#334155",
                  }}
                />
              </View>
            </>
          )}

          {/* Food Yes/No */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Food Required?
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                onPress={() => handleInputChange("foodYesNo", "yes")}
                style={{
                  backgroundColor:
                    formData.foodYesNo === "yes" ? "#3B82F6" : "#E0E7FF",
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    color: formData.foodYesNo === "yes" ? "#fff" : "#1E293B",
                    fontWeight: "600",
                  }}
                >
                  Yes
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleInputChange("foodYesNo", "no")}
                style={{
                  backgroundColor:
                    formData.foodYesNo === "no" ? "#3B82F6" : "#E0E7FF",
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    color: formData.foodYesNo === "no" ? "#fff" : "#1E293B",
                    fontWeight: "600",
                  }}
                >
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {formData.foodYesNo === "yes" && (
            <>
              {/* Food Amount */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: 8,
                    fontSize: 16,
                  }}
                >
                  Food Amount
                </Text>
                <TextInput
                  placeholder="Enter food amount"
                  value={formData.foodAmount}
                  onChangeText={(text) => handleInputChange("foodAmount", text)}
                  keyboardType="numeric"
                  style={{
                    borderWidth: 1,
                    borderColor: "#CBD5E1",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    backgroundColor: "#F9FAFB",
                    color: "#334155",
                  }}
                />
              </View>
            </>
          )}

          {/* Grand Total */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Grand Total
            </Text>
            <TextInput
              placeholder="Grand total"
              value={formData.grandTotal}
              editable={false}
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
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
              placeholder="Enter description"
              value={formData.description}
              onChangeText={(text) => handleInputChange("description", text)}
              style={{
                borderWidth: 1,
                borderColor: errors.description ? "#EF4444" : "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                minHeight: 100,
                color: "#334155",
              }}
            />
            {errors.description ? (
              <Text style={{ color: "#EF4444", marginTop: 6 }}>
                {errors.description}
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
              When you take casual leave more than 2 days in a row, it requires
              a Doctor's prescription.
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
              participation. Investigate weekend attendance patterns for
              potential overtime compensation.
            </Text>
          </View>
        </>
      ) : (
        <>
          {/* Purpose */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Purpose
            </Text>
            <TextInput
              placeholder="Enter purpose"
              value={formData.purpose}
              onChangeText={(text) => handleInputChange("purpose", text)}
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
          </View>

          {/* Date */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Date
            </Text>
            <TouchableOpacity
              onPress={() => openDatePicker("start")}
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
                  color: formData.startDate ? "#0F172A" : "#94A3B8",
                  fontSize: 16,
                }}
              >
                {formData.startDate || "Select Date"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Client */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Client
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {clients.map(({ key, label }) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => handleInputChange("client", key)}
                  style={{
                    backgroundColor:
                      formData.client === key ? "#3B82F6" : "#E0E7FF",
                    paddingVertical: 10,
                    paddingHorizontal: 18,
                    borderRadius: 24,
                  }}
                >
                  <Text
                    style={{
                      color: formData.client === key ? "#fff" : "#1E293B",
                      fontWeight: "600",
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            {errors.client ? (
              <Text style={{ color: "#EF4444", marginTop: 6 }}>
                {errors.client}
              </Text>
            ) : null}
          </View>

          {/* Location */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Location
            </Text>
            <TextInput
              placeholder="Enter location"
              value={formData.location}
              onChangeText={(text) => handleInputChange("location", text)}
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
          </View>

          {/* Vehicle Type */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Vehicle Type
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
              {vehicleTypes.map(({ key, label }) => (
                <TouchableOpacity
                  key={key}
                  onPress={() => handleInputChange("vehicleType", key)}
                  style={{
                    backgroundColor:
                      formData.vehicleType === key ? "#3B82F6" : "#E0E7FF",
                    paddingVertical: 10,
                    paddingHorizontal: 18,
                    borderRadius: 24,
                  }}
                >
                  <Text
                    style={{
                      color: formData.vehicleType === key ? "#fff" : "#1E293B",
                      fontWeight: "600",
                    }}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Vehicle Fare Amount */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Vehicle Fare Amount
            </Text>
            <TextInput
              placeholder="Enter vehicle fare amount"
              value={formData.vehicleFareAmount}
              onChangeText={(text) =>
                handleInputChange("vehicleFareAmount", text)
              }
              keyboardType="numeric"
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
          </View>

          {/* Food Yes/No */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Food Required?
            </Text>
            <View style={{ flexDirection: "row", gap: 12 }}>
              <TouchableOpacity
                onPress={() => handleInputChange("foodYesNo", "yes")}
                style={{
                  backgroundColor:
                    formData.foodYesNo === "yes" ? "#3B82F6" : "#E0E7FF",
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    color: formData.foodYesNo === "yes" ? "#fff" : "#1E293B",
                    fontWeight: "600",
                  }}
                >
                  Yes
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleInputChange("foodYesNo", "no")}
                style={{
                  backgroundColor:
                    formData.foodYesNo === "no" ? "#3B82F6" : "#E0E7FF",
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                  borderRadius: 24,
                }}
              >
                <Text
                  style={{
                    color: formData.foodYesNo === "no" ? "#fff" : "#1E293B",
                    fontWeight: "600",
                  }}
                >
                  No
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {formData.foodYesNo === "yes" && (
            <>
              {/* Food Amount */}
              <View style={{ marginBottom: 20 }}>
                <Text
                  style={{
                    fontWeight: "600",
                    color: "#334155",
                    marginBottom: 8,
                    fontSize: 16,
                  }}
                >
                  Food Amount
                </Text>
                <TextInput
                  placeholder="Enter food amount"
                  value={formData.foodAmount}
                  onChangeText={(text) => handleInputChange("foodAmount", text)}
                  keyboardType="numeric"
                  style={{
                    borderWidth: 1,
                    borderColor: "#CBD5E1",
                    borderRadius: 12,
                    paddingHorizontal: 16,
                    paddingVertical: 14,
                    fontSize: 16,
                    backgroundColor: "#F9FAFB",
                    color: "#334155",
                  }}
                />
              </View>
            </>
          )}

          {/* Grand Total */}
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontWeight: "600",
                color: "#334155",
                marginBottom: 8,
                fontSize: 16,
              }}
            >
              Grand Total
            </Text>
            <TextInput
              placeholder="Grand total"
              value={formData.grandTotal}
              editable={false}
              style={{
                borderWidth: 1,
                borderColor: "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                color: "#334155",
              }}
            />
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
              placeholder="Enter description"
              value={formData.description}
              onChangeText={(text) => handleInputChange("description", text)}
              style={{
                borderWidth: 1,
                borderColor: errors.description ? "#EF4444" : "#CBD5E1",
                borderRadius: 12,
                paddingHorizontal: 16,
                paddingVertical: 14,
                fontSize: 16,
                backgroundColor: "#F9FAFB",
                minHeight: 100,
                color: "#334155",
              }}
            />
            {errors.description ? (
              <Text style={{ color: "#EF4444", marginTop: 6 }}>
                {errors.description}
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
              When you take casual leave more than 2 days in a row, it requires
              a Doctor's prescription.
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
              participation. Investigate weekend attendance patterns for
              potential overtime compensation.
            </Text>
          </View>
        </>
      )}

      {/* Receipts - Placeholder for now */}
      <View style={{ marginBottom: 32 }}>
        <Text
          style={{
            fontWeight: "600",
            color: "#334155",
            marginBottom: 8,
            fontSize: 16,
          }}
        >
          Receipts (Optional)
        </Text>
        <TouchableOpacity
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
          <Upload size={20} color="#64748B" />
          <Text style={{ marginLeft: 12, color: "#64748B", fontSize: 16 }}>
            Upload receipts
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
            {loading ? "Submitting..." : "Submit"}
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
          minimumDate={new Date(2000, 0, 1)}
          maximumDate={new Date(2100, 11, 31)}
        />
      )}
    </ScrollView>
  );
};

export default AddReimbursement;
