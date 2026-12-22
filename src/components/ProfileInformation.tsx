import React from "react";
import { View, Text, TouchableOpacity, Image, Pressable } from "react-native";
import {
  Briefcase,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
  User,
  Edit,
  Globe,
} from "lucide-react-native";

interface ProfileData {
  name: string;
  email: string;
  phone?: string;
  position?: string;
  department?: string;
  address?: string;
  avatarUrl?: string;
  locationUrl?: string;
  createdAt?: string;
}

const ProfileInformation = ({
  profileData,
  onEdit,
  onCall,
  onEmail,
  onOpenLocation,
}: {
  profileData: ProfileData | null;
  onEdit?: () => void;
  onCall?: (phone?: string) => void;
  onEmail?: (email?: string) => void;
  onOpenLocation?: (url?: string) => void;
}) => {
  return (
    <View className="bg-white rounded-2xl shadow-md overflow-hidden mb-6">
      <View className="flex-row items-center justify-between p-4 border-b border-gray-100">
        <View className="flex-row items-center">
          <View className="w-14 h-14 rounded-full overflow-hidden bg-blue-50 items-center justify-center">
            {profileData?.avatarUrl ? (
              <Image
                source={{ uri: profileData.avatarUrl }}
                className="w-14 h-14"
              />
            ) : (
              <User size={28} color="#2563EB" />
            )}
          </View>
          <View className="ml-4">
            <Text className="text-gray-800 font-bold text-lg">
              {profileData?.name ?? "—"}
            </Text>
            <Text className="text-gray-500 text-sm">
              {profileData?.position
                ? `${profileData.position}`
                : "No position"}
              {profileData?.department ? `  ${profileData.department}` : ""}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center">
          {onEdit && (
            <TouchableOpacity
              onPress={onEdit}
              className="p-2 mr-2 rounded-full bg-blue-50"
            >
              <Edit size={18} color="#1D4ED8" />
            </TouchableOpacity>
          )}
          <ChevronRight size={20} color="#9CA3AF" />
        </View>
      </View>

      <View className="p-4">
        <View className="flex-row mb-4">
          <View className="flex-1 pr-2">
            <View className="flex-row items-center mb-3">
              <View className="w-9 h-9 rounded-md items-center justify-center bg-violet-100">
                <Briefcase size={16} color="#7C3AED" />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-xs text-gray-400">Role</Text>
                <Text className="text-gray-700 font-medium">
                  {profileData?.position ?? "—"}
                  {profileData?.department ? `  ${profileData.department}` : ""}
                </Text>
              </View>
            </View>

            <View className="flex-row items-center mb-3">
              <View className="w-9 h-9 rounded-md items-center justify-center bg-green-100">
                <Phone size={16} color="#059669" />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-xs text-gray-400">Phone</Text>
                <Pressable onPress={() => onCall?.(profileData?.phone)}>
                  <Text className="text-gray-700 font-medium">
                    {profileData?.phone ?? "Not provided"}
                  </Text>
                </Pressable>
              </View>
            </View>

            <View className="flex-row items-center">
              <View className="w-9 h-9 rounded-md items-center justify-center bg-blue-100">
                <Mail size={16} color="#1D4ED8" />
              </View>
              <View className="ml-3 flex-1">
                <Text className="text-xs text-gray-400">Email</Text>
                <Pressable onPress={() => onEmail?.(profileData?.email)}>
                  <Text className="text-gray-700 font-medium" numberOfLines={1}>
                    {profileData?.email ?? "Not provided"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View className="w-48 pl-2">
            <View className="bg-gray-50 rounded-lg p-2 items-center justify-center">
              <Text className="text-xs text-gray-400">Location</Text>
              <Pressable
                className="mt-2 flex-row items-center"
                onPress={() => onOpenLocation?.(profileData?.locationUrl)}
              >
                <View className="w-9 h-9 rounded-md items-center justify-center bg-rose-100">
                  <MapPin size={16} color="#E11D48" />
                </View>
                <View className="ml-2 flex-1">
                  <Text
                    className="text-sm text-gray-700 font-medium"
                    numberOfLines={1}
                  >
                    {profileData?.address ?? "Not set"}
                  </Text>
                  {profileData?.locationUrl && (
                    <Text className="text-xs text-blue-500">Open in maps</Text>
                  )}
                </View>
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      <View className="p-3 border-t border-gray-100 flex-row items-center justify-between bg-white">
        <View className="flex-row items-center">
          <Globe size={16} color="#6B7280" />
          <Text className="ml-3 text-sm text-gray-500">
            Member Since:{" "}
            {profileData?.createdAt
              ? new Date(profileData.createdAt).toLocaleDateString("en-GB", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })
              : "Not available"}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default ProfileInformation;
