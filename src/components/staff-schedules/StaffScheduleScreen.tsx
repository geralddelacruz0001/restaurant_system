import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { ApiError } from "../../lib/api";
import { getStaff, type StaffMember } from "../../lib/staffApi";
import {
  createStaffSchedule,
  deactivateStaffSchedule,
  getStaffSchedules,
} from "../../lib/staffSchedulesApi";
import type {
  CreateStaffScheduleDay,
  StaffSchedule,
} from "../../types/staffSchedules";

type ScheduleRole = "admin" | "super_admin" | "co_worker" | "worker";

type Props = {
  role: ScheduleRole;
};

const DAYS = [
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
  { value: 7, label: "Sunday" },
];

function localDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function displayName(person: StaffMember): string {
  return person.fullName?.trim() || `Unnamed staff (${person.role})`;
}

function displayError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 0) return "Hindi ma-connect ang GeraldZone backend.";
    if (error.status === 401) return "Nag-expire ang session. Mag-login ulit.";
    if (error.status === 403) return "Wala kang permission para sa operation na ito.";
    return error.message;
  }

  return error instanceof Error ? error.message : "May hindi inaasahang error.";
}

export default function StaffScheduleScreen({ role }: Props) {
  const canManage = role === "admin" || role === "super_admin";

  const [schedules, setSchedules] = useState<StaffSchedule[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [shiftName, setShiftName] = useState("Regular Shift");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [breakMinutes, setBreakMinutes] = useState("60");
  const [effectiveFrom, setEffectiveFrom] = useState(localDateString());
  const [effectiveUntil, setEffectiveUntil] = useState("");
  const [changeReason, setChangeReason] = useState("");
  const [days, setDays] = useState<CreateStaffScheduleDay[]>(
    DAYS.map((day) => ({
      dayOfWeek: day.value,
      isWorkingDay: day.value !== 7,
    }))
  );
  const [deactivationId, setDeactivationId] = useState("");
  const [deactivationReason, setDeactivationReason] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const workingDayCount = useMemo(
    () => days.filter((day) => day.isWorkingDay).length,
    [days]
  );

  const loadData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const scheduleResult = await getStaffSchedules();
      setSchedules(scheduleResult.schedules);

      if (canManage) {
        const staffResult = await getStaff();
        setStaff(staffResult);

        setSelectedStaffId((current) => {
          if (current && staffResult.some((person) => person.id === current)) {
            return current;
          }
          return staffResult[0]?.id ?? "";
        });
      }
    } catch (loadError) {
      setError(displayError(loadError));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [canManage]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function toggleDay(dayOfWeek: number) {
    setDays((current) =>
      current.map((day) =>
        day.dayOfWeek === dayOfWeek
          ? { ...day, isWorkingDay: !day.isWorkingDay }
          : day
      )
    );
  }

  async function handleCreateSchedule() {
    if (!selectedStaffId) {
      Alert.alert("Select staff", "Pumili muna ng staff member.");
      return;
    }

    if (!shiftName.trim() || !changeReason.trim()) {
      Alert.alert("Required fields", "Ilagay ang shift name at reason.");
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(startTime) || !/^\d{2}:\d{2}$/.test(endTime)) {
      Alert.alert("Invalid time", "Gamitin ang HH:mm format, halimbawa 09:00.");
      return;
    }

    const [startHour, startMinute] = startTime.split(":").map(Number);
    const [endHour, endMinute] = endTime.split(":").map(Number);

    if (
      startHour > 23 || endHour > 23 ||
      startMinute > 59 || endMinute > 59
    ) {
      Alert.alert("Invalid time", "Hindi valid ang oras na inilagay.");
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom)) {
      Alert.alert("Invalid date", "Effective From format: YYYY-MM-DD.");
      return;
    }

    if (
      effectiveUntil &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveUntil) ||
        effectiveUntil < effectiveFrom)
    ) {
      Alert.alert("Invalid date", "Suriin ang Effective Until date.");
      return;
    }

    const parsedBreak = Number(breakMinutes);

    if (!Number.isInteger(parsedBreak) || parsedBreak < 0) {
      Alert.alert("Invalid break", "Break minutes must be a whole number.");
      return;
    }

    if (workingDayCount !== 6) {
      Alert.alert("Schedule days", "Pumili ng eksaktong 6 working days at 1 day off.");
      return;
    }

    setSaving(true);

    try {
      await createStaffSchedule({
        profileId: selectedStaffId,
        shiftName: shiftName.trim(),
        startTime,
        endTime,
        unpaidBreakMinutes: parsedBreak,
        effectiveFrom,
        effectiveUntil: effectiveUntil || null,
        changeReason: changeReason.trim(),
        days,
      });

      Alert.alert("Success", "Na-create ang staff schedule.");
      setChangeReason("");
      await loadData(true);
    } catch (createError) {
      Alert.alert("Schedule not created", displayError(createError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(scheduleId: string) {
    if (!deactivationReason.trim()) {
      Alert.alert("Required reason", "Maglagay muna ng deactivation reason.");
      return;
    }

    setSaving(true);

    try {
      await deactivateStaffSchedule(scheduleId, deactivationReason.trim());
      Alert.alert("Success", "Na-deactivate ang schedule.");
      setDeactivationId("");
      setDeactivationReason("");
      await loadData(true);
    } catch (deactivateError) {
      Alert.alert("Deactivation failed", displayError(deactivateError));
    } finally {
      setSaving(false);
    }
  }

  function confirmDeactivation(scheduleId: string) {
    Alert.alert(
      "Deactivate schedule?",
      "Hindi ito permanenteng buburahin. Itatala ang deactivation sa audit history.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Continue",
          style: "destructive",
          onPress: () => setDeactivationId(scheduleId),
        },
      ]
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void loadData(true)}
          tintColor="#FFD700"
        />
      }
    >
      <Text style={styles.title}>Staff Schedules</Text>
      <Text style={styles.subtitle}>
        {role === "co_worker"
          ? "View your assigned work schedule."
          : "Manage and review staff work schedules."}
      </Text>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity onPress={() => void loadData()}>
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {canManage && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Create Schedule</Text>

          <Text style={styles.fieldLabel}>Select Staff</Text>
          {staff.length === 0 ? (
            <Text style={styles.muted}>
              Walang staff records na available para sa account na ito.
            </Text>
          ) : (
            <View style={styles.staffList}>
              {staff.map((person) => (
                <TouchableOpacity
                  key={person.id}
                  style={[
                    styles.staffOption,
                    selectedStaffId === person.id && styles.selectedOption,
                  ]}
                  onPress={() => setSelectedStaffId(person.id)}
                >
                  <Text style={styles.staffName}>{displayName(person)}</Text>
                  <Text style={styles.muted}>{person.role}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          <Text style={styles.fieldLabel}>Shift Name</Text>
          <TextInput
            style={styles.input}
            value={shiftName}
            onChangeText={setShiftName}
            placeholder="Regular Shift"
            placeholderTextColor="#849087"
          />

          <View style={styles.twoColumns}>
            <View style={styles.column}>
              <Text style={styles.fieldLabel}>Start (HH:mm)</Text>
              <TextInput
                style={styles.input}
                value={startTime}
                onChangeText={setStartTime}
                placeholder="09:00"
                placeholderTextColor="#849087"
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.fieldLabel}>End (HH:mm)</Text>
              <TextInput
                style={styles.input}
                value={endTime}
                onChangeText={setEndTime}
                placeholder="18:00"
                placeholderTextColor="#849087"
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Unpaid Break (minutes)</Text>
          <TextInput
            style={styles.input}
            value={breakMinutes}
            onChangeText={setBreakMinutes}
            keyboardType="number-pad"
            placeholder="60"
            placeholderTextColor="#849087"
          />

          <View style={styles.twoColumns}>
            <View style={styles.column}>
              <Text style={styles.fieldLabel}>Effective From</Text>
              <TextInput
                style={styles.input}
                value={effectiveFrom}
                onChangeText={setEffectiveFrom}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#849087"
              />
            </View>
            <View style={styles.column}>
              <Text style={styles.fieldLabel}>Effective Until</Text>
              <TextInput
                style={styles.input}
                value={effectiveUntil}
                onChangeText={setEffectiveUntil}
                placeholder="Optional"
                placeholderTextColor="#849087"
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>Working Days (select 6)</Text>
          {DAYS.map((day) => {
            const selected = days.find(
              (item) => item.dayOfWeek === day.value
            )?.isWorkingDay;

            return (
              <TouchableOpacity
                key={day.value}
                style={styles.dayRow}
                onPress={() => toggleDay(day.value)}
              >
                <Text style={styles.dayText}>{day.label}</Text>
                <Text style={selected ? styles.dayWorking : styles.dayOff}>
                  {selected ? "WORKING" : "DAY OFF"}
                </Text>
              </TouchableOpacity>
            );
          })}
          <Text style={styles.muted}>
            {workingDayCount} working days selected. Exactly 6 required.
          </Text>

          <Text style={styles.fieldLabel}>Change Reason</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={changeReason}
            onChangeText={setChangeReason}
            multiline
            placeholder="Reason for creating this schedule"
            placeholderTextColor="#849087"
          />

          <TouchableOpacity
            style={[
              styles.primaryButton,
              (saving || staff.length === 0) && styles.disabledButton,
            ]}
            disabled={saving || staff.length === 0}
            onPress={() => void handleCreateSchedule()}
          >
            {saving ? (
              <ActivityIndicator color="#080D0B" />
            ) : (
              <Text style={styles.primaryButtonText}>Create Schedule</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Schedule Records</Text>

        {loading ? (
          <ActivityIndicator color="#FFD700" size="large" />
        ) : schedules.length === 0 ? (
          <Text style={styles.muted}>
            Wala pang schedule records na available.
          </Text>
        ) : (
          schedules.map((schedule) => (
            <View key={schedule.id} style={styles.scheduleItem}>
              <View style={styles.scheduleHeader}>
                <Text style={styles.scheduleName}>
                  {schedule.shiftName || "Staff Shift"}
                </Text>
                <Text
                  style={schedule.isActive ? styles.activeStatus : styles.inactiveStatus}
                >
                  {schedule.isActive ? "ACTIVE" : "INACTIVE"}
                </Text>
              </View>

              <Text style={styles.detailText}>
                Staff ID: {schedule.profileId}
              </Text>
              <Text style={styles.detailText}>
                Branch ID: {schedule.branchId}
              </Text>
              <Text style={styles.detailText}>
                Time: {schedule.startTime} – {schedule.endTime}
              </Text>
              <Text style={styles.detailText}>
                Unpaid break: {schedule.unpaidBreakMinutes} minutes
              </Text>
              <Text style={styles.detailText}>
                Effective: {schedule.effectiveFrom}
                {schedule.effectiveUntil ? ` to ${schedule.effectiveUntil}` : " onward"}
              </Text>
              <Text style={styles.detailText}>
                Timezone: {schedule.timezoneName}
              </Text>
              <Text style={styles.detailText}>
                Days: {schedule.days
                  .filter((day) => day.isWorkingDay)
                  .map((day) => DAYS.find((item) => item.value === day.dayOfWeek)?.label)
                  .filter(Boolean)
                  .join(", ") || "Not available"}
              </Text>

              {canManage && schedule.isActive && (
                <TouchableOpacity
                  style={styles.deactivateButton}
                  onPress={() => confirmDeactivation(schedule.id)}
                >
                  <Text style={styles.deactivateText}>Deactivate</Text>
                </TouchableOpacity>
              )}

              {canManage && deactivationId === schedule.id && (
                <View style={styles.deactivationPanel}>
                  <Text style={styles.fieldLabel}>Deactivation Reason</Text>
                  <TextInput
                    style={styles.input}
                    value={deactivationReason}
                    onChangeText={setDeactivationReason}
                    placeholder="Enter reason"
                    placeholderTextColor="#849087"
                  />
                  <View style={styles.twoColumns}>
                    <TouchableOpacity
                      style={styles.primaryButton}
                      disabled={saving}
                      onPress={() => void handleDeactivate(schedule.id)}
                    >
                      <Text style={styles.primaryButtonText}>
                        Confirm Deactivation
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.secondaryButton}
                      onPress={() => {
                        setDeactivationId("");
                        setDeactivationReason("");
                      }}
                    >
                      <Text style={styles.secondaryButtonText}>Cancel</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#080D0B" },
  content: { padding: 18, paddingBottom: 40 },
  title: { color: "#FFD700", fontSize: 26, fontWeight: "800", marginBottom: 5 },
  subtitle: { color: "#AAB5AD", fontSize: 14, marginBottom: 18 },
  card: {
    backgroundColor: "#101914",
    borderColor: "#26352B",
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    marginBottom: 18,
  },
  sectionTitle: { color: "#FFD700", fontSize: 19, fontWeight: "700", marginBottom: 14 },
  fieldLabel: { color: "#E6EDE8", fontSize: 13, fontWeight: "600", marginTop: 12, marginBottom: 6 },
  input: {
    backgroundColor: "#080D0B",
    color: "#FFFFFF",
    borderColor: "#34443A",
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 11,
    paddingVertical: 10,
    fontSize: 14,
  },
  multiline: { minHeight: 76, textAlignVertical: "top" },
  twoColumns: { flexDirection: "row", gap: 10, alignItems: "center" },
  column: { flex: 1 },
  staffList: { gap: 7 },
  staffOption: {
    padding: 11,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#34443A",
    backgroundColor: "#080D0B",
  },
  selectedOption: { borderColor: "#FFD700" },
  staffName: { color: "#FFFFFF", fontWeight: "600" },
  muted: { color: "#94A198", fontSize: 12, marginTop: 5 },
  dayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 10,
    borderBottomColor: "#26352B",
    borderBottomWidth: 1,
  },
  dayText: { color: "#E6EDE8" },
  dayWorking: { color: "#79D99A", fontWeight: "700", fontSize: 11 },
  dayOff: { color: "#F0B36B", fontWeight: "700", fontSize: 11 },
  primaryButton: {
    backgroundColor: "#FFD700",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    flex: 1,
  },
  primaryButtonText: { color: "#080D0B", fontWeight: "800" },
  disabledButton: { opacity: 0.5 },
  secondaryButton: {
    backgroundColor: "#26352B",
    padding: 13,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    flex: 1,
  },
  secondaryButtonText: { color: "#FFFFFF", fontWeight: "700" },
  scheduleItem: {
    borderTopColor: "#34443A",
    borderTopWidth: 1,
    paddingTop: 14,
    marginTop: 8,
  },
  scheduleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  scheduleName: { color: "#FFFFFF", fontWeight: "700", fontSize: 16, flex: 1 },
  activeStatus: { color: "#79D99A", fontSize: 11, fontWeight: "800" },
  inactiveStatus: { color: "#F0B36B", fontSize: 11, fontWeight: "800" },
  detailText: { color: "#B8C4BB", fontSize: 12, marginTop: 5 },
  deactivateButton: {
    alignSelf: "flex-start",
    backgroundColor: "#492323",
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 7,
    marginTop: 12,
  },
  deactivateText: { color: "#FFB4A8", fontWeight: "700" },
  deactivationPanel: {
    backgroundColor: "#080D0B",
    padding: 12,
    borderRadius: 9,
    marginTop: 12,
  },
  errorBox: {
    backgroundColor: "#492323",
    borderRadius: 9,
    padding: 12,
    marginBottom: 14,
  },
  errorText: { color: "#FFD0C8" },
  retryText: { color: "#FFD700", fontWeight: "700", marginTop: 8 },
});