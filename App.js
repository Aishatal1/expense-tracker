import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    FlatList,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

const DEFAULT_API_URL = "http://127.0.0.1:8000";

function currentDate() {
    const now = new Date();
    const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
}

function blankForm() {
    return {
        title: "",
        amount: "",
        category: "",
        expense_date: currentDate(),
        description: "",
        payment_method: "",
    };
}

function normalizeApiUrl(value) {
    return value
        .trim()
        .replace(/\/+$/, "")
        .replace(/\/api$/, "");
}

function dateOnly(value) {
    return value ? String(value).slice(0, 10) : "";
}

function displayAmount(value) {
    const amount = Number(value);
    return Number.isFinite(amount) ? amount.toFixed(2) : String(value ?? "");
}

export default function App() {
    const [apiInput, setApiInput] = useState(DEFAULT_API_URL);
    const [apiUrl, setApiUrl] = useState(DEFAULT_API_URL);
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");
    const [formVisible, setFormVisible] = useState(false);
    const [editingExpense, setEditingExpense] = useState(null);
    const [form, setForm] = useState(blankForm);
    const [formError, setFormError] = useState("");
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const request = useCallback(
        async (path, options = {}) => {
            const response = await fetch(`${apiUrl}/api${path}`, {
                ...options,
                headers: {
                    Accept: "application/json",
                    ...(options.body
                        ? { "Content-Type": "application/json" }
                        : {}),
                    ...options.headers,
                },
            });
            const data =
                response.status === 204
                    ? null
                    : await response.json().catch(() => null);

            if (!response.ok) {
                const validationMessage = data?.errors
                    ? Object.values(data.errors).flat().join(" ")
                    : "";
                throw new Error(
                    validationMessage ||
                        data?.message ||
                        `Request failed (${response.status})`,
                );
            }

            return data;
        },
        [apiUrl],
    );

    const loadExpenses = useCallback(
        async (refresh = false) => {
            if (refresh) {
                setRefreshing(true);
            } else {
                setLoading(true);
            }
            setError("");

            try {
                const data = await request("/expenses");
                setExpenses(Array.isArray(data) ? data : []);
            } catch (requestError) {
                setError(requestError.message || "Unable to load expenses.");
            } finally {
                setLoading(false);
                setRefreshing(false);
            }
        },
        [request],
    );

    useEffect(() => {
        loadExpenses();
    }, [loadExpenses]);

    const connectToApi = () => {
        const nextUrl = normalizeApiUrl(apiInput);
        if (!nextUrl) {
            setError("Enter an API base URL.");
            return;
        }

        setError("");
        if (nextUrl === apiUrl) {
            loadExpenses();
        } else {
            setApiUrl(nextUrl);
        }
    };

    const openAddForm = () => {
        setEditingExpense(null);
        setForm(blankForm());
        setFormError("");
        setFormVisible(true);
    };

    const openEditForm = async (expense) => {
        setError("");
        try {
            const detailedExpense = await request(`/expenses/${expense.id}`);
            setEditingExpense(detailedExpense);
            setForm({
                title: detailedExpense.title || "",
                amount: String(detailedExpense.amount ?? ""),
                category: detailedExpense.category || "",
                expense_date: dateOnly(detailedExpense.expense_date),
                description: detailedExpense.description || "",
                payment_method: detailedExpense.payment_method || "",
            });
            setFormError("");
            setFormVisible(true);
        } catch (requestError) {
            setError(requestError.message || "Unable to load expense details.");
        }
    };

    const updateField = (field, value) => {
        setForm((current) => ({ ...current, [field]: value }));
    };

    const saveExpense = async () => {
        const amount = Number(form.amount);
        if (
            !form.title.trim() ||
            !form.category.trim() ||
            !form.expense_date.trim()
        ) {
            setFormError("Title, category, and date are required.");
            return;
        }
        if (!/^\d{4}-\d{2}-\d{2}$/.test(form.expense_date)) {
            setFormError("Use a date in YYYY-MM-DD format.");
            return;
        }
        if (!Number.isFinite(amount) || amount <= 0) {
            setFormError("Amount must be a number greater than zero.");
            return;
        }

        setSaving(true);
        setFormError("");
        const payload = {
            ...form,
            title: form.title.trim(),
            category: form.category.trim(),
            amount,
            description: form.description.trim() || null,
            payment_method: form.payment_method.trim() || null,
        };

        try {
            if (editingExpense) {
                await request(`/expenses/${editingExpense.id}`, {
                    method: "PUT",
                    body: JSON.stringify(payload),
                });
            } else {
                await request("/expenses", {
                    method: "POST",
                    body: JSON.stringify(payload),
                });
            }
            setFormVisible(false);
            await loadExpenses(true);
        } catch (requestError) {
            setFormError(requestError.message || "Unable to save expense.");
        } finally {
            setSaving(false);
        }
    };

    const confirmDelete = async () => {
        if (!deleteTarget) {
            return;
        }

        setDeleting(true);
        setError("");
        try {
            await request(`/expenses/${deleteTarget.id}`, { method: "DELETE" });
            setDeleteTarget(null);
            await loadExpenses(true);
        } catch (requestError) {
            setError(requestError.message || "Unable to delete expense.");
            setDeleteTarget(null);
        } finally {
            setDeleting(false);
        }
    };

    const renderExpense = ({ item }) => (
        <View style={styles.expenseCard}>
            <View style={styles.expenseHeader}>
                <View style={styles.expenseTitleContainer}>
                    <Text style={styles.expenseTitle}>{item.title}</Text>
                    <Text style={styles.expenseMeta}>
                        {item.category} · {dateOnly(item.expense_date)}
                    </Text>
                </View>
                <Text style={styles.amount}>{displayAmount(item.amount)}</Text>
            </View>
            {item.description ? (
                <Text style={styles.description}>{item.description}</Text>
            ) : null}
            <View style={styles.cardActions}>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => openEditForm(item)}
                    style={({ pressed }) => [
                        styles.secondaryButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.secondaryButtonText}>Edit</Text>
                </Pressable>
                <Pressable
                    accessibilityRole="button"
                    onPress={() => setDeleteTarget(item)}
                    style={({ pressed }) => [
                        styles.dangerButton,
                        pressed && styles.pressed,
                    ]}
                >
                    <Text style={styles.dangerButtonText}>Delete</Text>
                </Pressable>
            </View>
        </View>
    );

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar barStyle="dark-content" backgroundColor="#f8fafc" />
            <KeyboardAvoidingView
                style={styles.container}
                behavior={Platform.OS === "ios" ? "padding" : undefined}
            >
                <View style={styles.header}>
                    <Text style={styles.title}>Expense Tracker</Text>
                    <Text style={styles.subtitle}>
                        Your spending, all in one place.
                    </Text>
                </View>

                <View style={styles.apiSection}>
                    <Text style={styles.label}>API base URL</Text>
                    <View style={styles.apiRow}>
                        <TextInput
                            value={apiInput}
                            onChangeText={setApiInput}
                            style={[styles.input, styles.apiInput]}
                            autoCapitalize="none"
                            autoCorrect={false}
                            placeholder="http://127.0.0.1:8000"
                            placeholderTextColor="#94a3b8"
                        />
                        <Pressable
                            accessibilityRole="button"
                            onPress={connectToApi}
                            style={({ pressed }) => [
                                styles.primaryButton,
                                pressed && styles.pressed,
                            ]}
                        >
                            <Text style={styles.primaryButtonText}>
                                Connect
                            </Text>
                        </Pressable>
                    </View>
                    <Text style={styles.helpText}>
                        Enter the server address only; /api is added
                        automatically.
                    </Text>
                    <Text style={styles.helpText}>
                        On another device, use your PC&apos;s LAN IP, such as
                        http://192.168.1.20:8000.
                    </Text>
                </View>

                <View style={styles.toolbar}>
                    <Text style={styles.sectionTitle}>Expenses</Text>
                    <Pressable
                        accessibilityRole="button"
                        onPress={openAddForm}
                        style={({ pressed }) => [
                            styles.primaryButton,
                            pressed && styles.pressed,
                        ]}
                    >
                        <Text style={styles.primaryButtonText}>
                            + Add expense
                        </Text>
                    </Pressable>
                </View>

                {error ? <Text style={styles.errorText}>{error}</Text> : null}

                {loading ? (
                    <ActivityIndicator
                        style={styles.loader}
                        size="large"
                        color="#2563eb"
                    />
                ) : (
                    <FlatList
                        data={expenses}
                        keyExtractor={(item) => String(item.id)}
                        renderItem={renderExpense}
                        contentContainerStyle={
                            expenses.length === 0
                                ? styles.emptyList
                                : styles.list
                        }
                        refreshControl={
                            <RefreshControl
                                refreshing={refreshing}
                                onRefresh={() => loadExpenses(true)}
                            />
                        }
                        ListEmptyComponent={
                            <View style={styles.emptyState}>
                                <Text style={styles.emptyTitle}>
                                    No expenses yet
                                </Text>
                                <Text style={styles.emptyText}>
                                    Add your first expense or check the API URL.
                                </Text>
                            </View>
                        }
                    />
                )}
            </KeyboardAvoidingView>

            <Modal
                visible={formVisible}
                animationType="slide"
                transparent
                onRequestClose={() => setFormVisible(false)}
            >
                <KeyboardAvoidingView
                    style={styles.modalBackdrop}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                    <View style={styles.modalCard}>
                        <ScrollView keyboardShouldPersistTaps="handled">
                            <Text style={styles.modalTitle}>
                                {editingExpense
                                    ? "Edit expense"
                                    : "Add expense"}
                            </Text>
                            <FormField
                                label="Title"
                                value={form.title}
                                onChangeText={(value) =>
                                    updateField("title", value)
                                }
                                placeholder="Coffee"
                            />
                            <FormField
                                label="Amount"
                                value={form.amount}
                                onChangeText={(value) =>
                                    updateField("amount", value)
                                }
                                placeholder="3.25"
                                keyboardType="decimal-pad"
                            />
                            <FormField
                                label="Category"
                                value={form.category}
                                onChangeText={(value) =>
                                    updateField("category", value)
                                }
                                placeholder="Food"
                            />
                            <FormField
                                label="Date (YYYY-MM-DD)"
                                value={form.expense_date}
                                onChangeText={(value) =>
                                    updateField("expense_date", value)
                                }
                                placeholder="2026-12-12"
                                autoCapitalize="none"
                            />
                            <FormField
                                label="Description (optional)"
                                value={form.description}
                                onChangeText={(value) =>
                                    updateField("description", value)
                                }
                                placeholder="Coffee between classes"
                                multiline
                            />
                            <FormField
                                label="Payment method (optional)"
                                value={form.payment_method}
                                onChangeText={(value) =>
                                    updateField("payment_method", value)
                                }
                                placeholder="Cash"
                            />
                            {formError ? (
                                <Text style={styles.errorText}>
                                    {formError}
                                </Text>
                            ) : null}
                            <View style={styles.modalActions}>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={() => setFormVisible(false)}
                                    disabled={saving}
                                    style={styles.secondaryButton}
                                >
                                    <Text style={styles.secondaryButtonText}>
                                        Cancel
                                    </Text>
                                </Pressable>
                                <Pressable
                                    accessibilityRole="button"
                                    onPress={saveExpense}
                                    disabled={saving}
                                    style={({ pressed }) => [
                                        styles.primaryButton,
                                        pressed && styles.pressed,
                                        saving && styles.disabled,
                                    ]}
                                >
                                    {saving ? (
                                        <ActivityIndicator color="#ffffff" />
                                    ) : (
                                        <Text style={styles.primaryButtonText}>
                                            {editingExpense
                                                ? "Save changes"
                                                : "Add expense"}
                                        </Text>
                                    )}
                                </Pressable>
                            </View>
                        </ScrollView>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                visible={Boolean(deleteTarget)}
                animationType="fade"
                transparent
                onRequestClose={() => setDeleteTarget(null)}
            >
                <View style={styles.modalBackdrop}>
                    <View style={styles.confirmCard}>
                        <Text style={styles.modalTitle}>Delete expense?</Text>
                        <Text style={styles.confirmText}>
                            This will permanently remove{" "}
                            {deleteTarget?.title || "this expense"}.
                        </Text>
                        <View style={styles.modalActions}>
                            <Pressable
                                accessibilityRole="button"
                                onPress={() => setDeleteTarget(null)}
                                disabled={deleting}
                                style={styles.secondaryButton}
                            >
                                <Text style={styles.secondaryButtonText}>
                                    Cancel
                                </Text>
                            </Pressable>
                            <Pressable
                                accessibilityRole="button"
                                onPress={confirmDelete}
                                disabled={deleting}
                                style={({ pressed }) => [
                                    styles.dangerButton,
                                    pressed && styles.pressed,
                                    deleting && styles.disabled,
                                ]}
                            >
                                {deleting ? (
                                    <ActivityIndicator color="#ffffff" />
                                ) : (
                                    <Text style={styles.dangerButtonText}>
                                        Delete
                                    </Text>
                                )}
                            </Pressable>
                        </View>
                    </View>
                </View>
            </Modal>
        </SafeAreaView>
    );
}

function FormField({ label, multiline = false, ...props }) {
    return (
        <View style={styles.field}>
            <Text style={styles.label}>{label}</Text>
            <TextInput
                {...props}
                multiline={multiline}
                placeholderTextColor="#94a3b8"
                style={[styles.input, multiline && styles.textArea]}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: "#f8fafc",
    },
    container: {
        flex: 1,
        paddingHorizontal: 20,
        paddingTop: 16,
    },
    header: {
        marginBottom: 20,
    },
    title: {
        fontSize: 28,
        fontWeight: "700",
        color: "#0f172a",
    },
    subtitle: {
        marginTop: 4,
        fontSize: 14,
        color: "#64748b",
    },
    apiSection: {
        marginBottom: 20,
    },
    apiRow: {
        flexDirection: "row",
        alignItems: "center",
    },
    apiInput: {
        flex: 1,
        marginRight: 8,
    },
    label: {
        marginBottom: 6,
        fontSize: 13,
        fontWeight: "600",
        color: "#334155",
    },
    input: {
        borderWidth: 1,
        borderColor: "#cbd5e1",
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 16,
        color: "#0f172a",
        backgroundColor: "#ffffff",
    },
    helpText: {
        marginTop: 6,
        fontSize: 12,
        color: "#64748b",
    },
    toolbar: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: "700",
        color: "#0f172a",
    },
    primaryButton: {
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 10,
        backgroundColor: "#2563eb",
    },
    primaryButtonText: {
        color: "#ffffff",
        fontWeight: "600",
    },
    secondaryButton: {
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#cbd5e1",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "#ffffff",
    },
    secondaryButtonText: {
        color: "#334155",
        fontWeight: "600",
    },
    dangerButton: {
        alignItems: "center",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "#dc2626",
    },
    dangerButtonText: {
        color: "#ffffff",
        fontWeight: "600",
    },
    pressed: {
        opacity: 0.7,
    },
    disabled: {
        opacity: 0.6,
    },
    list: {
        paddingBottom: 24,
    },
    emptyList: {
        flexGrow: 1,
        justifyContent: "center",
    },
    emptyState: {
        alignItems: "center",
        padding: 32,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: "600",
        color: "#0f172a",
    },
    emptyText: {
        marginTop: 8,
        color: "#64748b",
        textAlign: "center",
    },
    loader: {
        marginTop: 40,
    },
    errorText: {
        marginBottom: 12,
        color: "#b91c1c",
    },
    expenseCard: {
        marginBottom: 12,
        padding: 16,
        borderWidth: 1,
        borderColor: "#e2e8f0",
        borderRadius: 12,
        backgroundColor: "#ffffff",
    },
    expenseHeader: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
    },
    expenseTitleContainer: {
        flex: 1,
        paddingRight: 12,
    },
    expenseTitle: {
        fontSize: 16,
        fontWeight: "600",
        color: "#0f172a",
    },
    expenseMeta: {
        marginTop: 4,
        fontSize: 13,
        color: "#64748b",
    },
    amount: {
        fontSize: 18,
        fontWeight: "700",
        color: "#0f172a",
    },
    description: {
        marginTop: 10,
        color: "#475569",
    },
    cardActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 8,
        marginTop: 14,
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: "center",
        padding: 20,
        backgroundColor: "rgba(15, 23, 42, 0.45)",
    },
    modalCard: {
        maxHeight: "90%",
        padding: 20,
        borderRadius: 16,
        backgroundColor: "#ffffff",
    },
    confirmCard: {
        padding: 20,
        borderRadius: 16,
        backgroundColor: "#ffffff",
    },
    modalTitle: {
        marginBottom: 16,
        fontSize: 22,
        fontWeight: "700",
        color: "#0f172a",
    },
    field: {
        marginBottom: 14,
    },
    textArea: {
        minHeight: 80,
        textAlignVertical: "top",
    },
    modalActions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 10,
        marginTop: 8,
    },
    confirmText: {
        marginBottom: 20,
        color: "#475569",
    },
});
