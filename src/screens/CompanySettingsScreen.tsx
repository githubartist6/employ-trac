import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from "react-native";
import {
  ChevronLeft,
  Save,
  Building,
  MapPin,
  Phone,
  Mail,
  Globe,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { RootStackParamList } from "../navigation/AppNavigator";

const CompanySettingsScreen = () => {
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  const [companyData, setCompanyData] = useState({
    name: "HRMaster Pro Inc.",
    address: "456 Corporate Blvd, Floor 10, Business City, BC 12345",
    phone: "+1 (555) 987-6543",
    email: "contact@hrmasterpro.com",
    website: "https://www.hrmasterpro.com",
    industry: "Human Resources",
    size: "50-200 employees",
  });

  const handleSave = () => {
    // Here you would typically save the data to backend or AsyncStorage
    Alert.alert("Success", "Company settings saved successfully!");
  };

  return (
    <SafeAreaView className="flex-1 bg-gray-50">
      <View className="flex-row items-center px-4 py-4 bg-white border-b border-gray-200">
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ChevronLeft size={24} color="#2196F3" />
        </TouchableOpacity>
        <Text className="text-xl font-bold text-gray-800 ml-4">
          Company Settings
        </Text>
      </View>

      <ScrollView
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <Text className="text-lg font-semibold text-gray-800 mb-4">
            Company Information
          </Text>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Company Name</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Building size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={companyData.name}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, name: text })
                }
                placeholder="Enter company name"
              />
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Address</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <MapPin size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={companyData.address}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, address: text })
                }
                placeholder="Enter company address"
                multiline
              />
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Phone</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Phone size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={companyData.phone}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, phone: text })
                }
                placeholder="Enter phone number"
                keyboardType="phone-pad"
              />
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Email</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Mail size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={companyData.email}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, email: text })
                }
                placeholder="Enter email address"
                keyboardType="email-address"
              />
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Website</Text>
            <View className="flex-row items-center border border-gray-300 rounded-lg px-4 py-3">
              <Globe size={20} color="#9E9E9E" />
              <TextInput
                className="flex-1 ml-3 text-gray-800"
                value={companyData.website}
                onChangeText={(text) =>
                  setCompanyData({ ...companyData, website: text })
                }
                placeholder="Enter website URL"
                keyboardType="url"
              />
            </View>
          </View>

          <View className="mb-4">
            <Text className="text-gray-600 mb-2">Industry</Text>
            <TextInput
              className="border border-gray-300 rounded-lg px-4 py-3 text-gray-800"
              value={companyData.industry}
              onChangeText={(text) =>
                setCompanyData({ ...companyData, industry: text })
              }
              placeholder="Enter industry"
            />
          </View>

          <View className="mb-6">
            <Text className="text-gray-600 mb-2">Company Size</Text>
            <TextInput
              className="border border-gray-300 rounded-lg px-4 py-3 text-gray-800"
              value={companyData.size}
              onChangeText={(text) =>
                setCompanyData({ ...companyData, size: text })
              }
              placeholder="Enter company size"
            />
          </View>

          <TouchableOpacity
            onPress={handleSave}
            className="bg-blue-500 rounded-lg py-3 items-center"
          >
            <View className="flex-row items-center">
              <Save size={20} color="#FFFFFF" />
              <Text className="text-white font-semibold ml-2">
                Save Changes
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default CompanySettingsScreen;
