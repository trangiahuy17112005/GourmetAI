import { useState, useEffect } from 'react';
import { ShoppingCart, Plus, X, Check, Trash2, BookPlus, RefreshCw } from 'lucide-react';
import Sidebar from '../components/Sidebar';
import ConfirmDialog from '../components/ConfirmDialog';
import toast from 'react-hot-toast';
import api from '../services/api';

const CATEGORIES = ['Vegetables', 'Fruits', 'Dairy', 'Meat', 'Grains', 'Spices', 'Other'];

const ShoppingList = () => {
    const [items, setItems] = useState([]);
    const [groupedItems, setGroupedItems] = useState({});
    const [showAddModal, setShowAddModal] = useState(false);
    const [confirmDialog, setConfirmDialog] = useState({
        isOpen: false,
        variant: 'delete',
        title: 'localhost:5173 cho biết',
        message: '',
        action: null
    });
    const [actionLoading, setActionLoading] = useState({
        loadRecipes: false,
        addToPantry: false,
        clearChecked: false,
        clearAll: false,
        addItem: false,
        deletingItemId: null,
        confirming: false
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchShoppingList();
    }, []);

    const fetchShoppingList = async () => {
        setLoading(true);
        try {
            const response = await api.get('/shopping-list');
            const list = response.data?.data?.shoppingList || response.data?.data?.items || [];
            // handle both flat array and grouped format
            const flatItems = Array.isArray(list)
                ? list.flatMap(item => item.items ? item.items.map(i => ({ ...i, category: item.category })) : [item])
                : [];
            setItems(flatItems);
            organizeByGroup(flatItems);
        } catch (error) {
            console.error('Error fetching shopping list:', error);
            toast.error('Failed to load shopping list');
        } finally {
            setLoading(false);
        }
    };

    const organizeByGroup = (itemsList) => {
        const grouped = {};
        itemsList.forEach(item => {
            const group = item.category || 'Other';
            if (!grouped[group]) grouped[group] = [];
            grouped[group].push(item);
        });
        setGroupedItems(grouped);
    };

    const handleToggleChecked = async (id) => {
        // Optimistic update
        const updatedItems = items.map(item =>
            item.id === id ? { ...item, is_checked: !item.is_checked } : item
        );
        setItems(updatedItems);
        organizeByGroup(updatedItems);

        try {
            await api.put(`/shopping-list/${id}/toggle`, {});
        } catch (error) {
            console.error('Error toggling item:', error);
            // Rollback on error
            setItems(items);
            organizeByGroup(items);
            toast.error('Failed to update item');
        }
    };

    const handleDeleteItem = async (id) => {
        openConfirmDialog({
            variant: 'delete',
            message: 'Are you sure you want to delete this item?',
            action: 'deleteItem',
            payload: { id }
        });
    };

    const deleteItemById = async (id) => {
        setActionLoading((prev) => ({ ...prev, deletingItemId: id }));
        try {
            await api.delete(`/shopping-list/${id}`);
            const updatedItems = items.filter(item => item.id !== id);
            setItems(updatedItems);
            organizeByGroup(updatedItems);
            toast.success('Item removed');
        } catch (error) {
            toast.error('Failed to delete item');
        } finally {
            setActionLoading((prev) => ({ ...prev, deletingItemId: null }));
        }
    };

    const handleClearChecked = async () => {
        openConfirmDialog({
            variant: 'delete',
            message: 'Remove all checked items?',
            action: 'clearChecked'
        });
    };

    const clearCheckedItems = async () => {
        setActionLoading((prev) => ({ ...prev, clearChecked: true }));
        try {
            await api.delete('/shopping-list/clear/checked');
            const updatedItems = items.filter(item => !item.is_checked);
            setItems(updatedItems);
            organizeByGroup(updatedItems);
            toast.success('Checked items cleared');
        } catch (error) {
            toast.error('Failed to clear items');
        } finally {
            setActionLoading((prev) => ({ ...prev, clearChecked: false }));
        }
    };

    const handleAddToPantry = async () => {
        const checkedCount = items.filter(item => item.is_checked).length;
        if (checkedCount === 0) {
            openConfirmDialog({
                variant: 'info',
                message: 'No items checked',
                action: 'noop'
            });
            return;
        }

        openConfirmDialog({
            variant: 'add',
            message: `Add ${checkedCount} checked items to pantry?`,
            action: 'addToPantry'
        });
    };

    const addCheckedItemsToPantry = async () => {
        setActionLoading((prev) => ({ ...prev, addToPantry: true }));
        try {
            await api.post('/shopping-list/add-to-pantry');
            const updatedItems = items.filter(item => !item.is_checked);
            setItems(updatedItems);
            organizeByGroup(updatedItems);
            toast.success('Items added to pantry');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add items to pantry');
        } finally {
            setActionLoading((prev) => ({ ...prev, addToPantry: false }));
        }
    };

    const handleLoadFromRecipes = async () => {
        if (actionLoading.loadRecipes) return;
        setActionLoading((prev) => ({ ...prev, loadRecipes: true }));
        try {
            const response = await api.post('/shopping-list/load-from-recipes', {});
            await fetchShoppingList();
            const total = response.data?.data?.total ?? 0;
            toast.success(`Loaded ${total} ingredients from recipes`);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to load ingredients from recipes');
        } finally {
            setActionLoading((prev) => ({ ...prev, loadRecipes: false }));
        }
    };

    const handleClearAll = async () => {
        if (totalCount === 0) {
            toast.error('Shopping list is already empty');
            return;
        }

        openConfirmDialog({
            variant: 'delete',
            message: 'Clear all items in shopping list?',
            action: 'clearAll'
        });
    };

    const clearAllItems = async () => {
        setActionLoading((prev) => ({ ...prev, clearAll: true }));
        try {
            await api.delete('/shopping-list/clear/all');
            setItems([]);
            setGroupedItems({});
            toast.success('All shopping items cleared');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to clear all items');
        } finally {
            setActionLoading((prev) => ({ ...prev, clearAll: false }));
        }
    };

    const openConfirmDialog = ({ variant, message, action, payload = null }) => {
        setConfirmDialog({
            isOpen: true,
            variant,
            title: 'localhost:5173 cho biết',
            message,
            action,
            payload
        });
    };

    const closeConfirmDialog = () => {
        setConfirmDialog((prev) => ({ ...prev, isOpen: false, action: null, payload: null }));
    };

    const handleConfirmDialog = async () => {
        const { action, payload } = confirmDialog;
        setActionLoading((prev) => ({ ...prev, confirming: true }));
        closeConfirmDialog();

        if (action === 'addToPantry') {
            await addCheckedItemsToPantry();
            setActionLoading((prev) => ({ ...prev, confirming: false }));
            return;
        }

        if (action === 'clearChecked') {
            await clearCheckedItems();
            setActionLoading((prev) => ({ ...prev, confirming: false }));
            return;
        }

        if (action === 'clearAll') {
            await clearAllItems();
            setActionLoading((prev) => ({ ...prev, confirming: false }));
            return;
        }

        if (action === 'deleteItem' && payload?.id) {
            await deleteItemById(payload.id);
            setActionLoading((prev) => ({ ...prev, confirming: false }));
            return;
        }

        setActionLoading((prev) => ({ ...prev, confirming: false }));
    };

    const checkedCount = items.filter(item => item.is_checked).length;
    const totalCount = items.length;

    if (loading) {
        return (
            <div className="min-h-screen bg-gray-50">
                <Sidebar />
                <div className="flex items-center justify-center h-96">
                    <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <Sidebar />

            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-3xl font-bold text-gray-900">Shopping List</h1>
                    <p className="text-gray-600 mt-1">
                        {totalCount > 0 ? `${checkedCount} of ${totalCount} items checked` : 'Your shopping list is empty'}
                    </p>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-3 mb-6">
                    <button
                        onClick={handleLoadFromRecipes}
                        disabled={actionLoading.loadRecipes}
                        className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {actionLoading.loadRecipes ? <RefreshCw className="w-5 h-5 animate-spin" /> : <BookPlus className="w-5 h-5" />}
                        {actionLoading.loadRecipes ? 'Loading...' : 'Load from Recipes'}
                    </button>
                    <button
                        onClick={() => {
                            setActionLoading((prev) => ({ ...prev, addItem: true }));
                            setShowAddModal(true);
                            setTimeout(() => setActionLoading((prev) => ({ ...prev, addItem: false })), 120);
                        }}
                        disabled={actionLoading.addItem}
                        className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                        {actionLoading.addItem ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
                        Add Item
                    </button>
                    {checkedCount > 0 && (
                        <>
                            <button
                                onClick={handleAddToPantry}
                                disabled={actionLoading.addToPantry}
                                className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {actionLoading.addToPantry ? <RefreshCw className="w-5 h-5 animate-spin" /> : <ShoppingCart className="w-5 h-5" />}
                                {actionLoading.addToPantry ? 'Adding...' : `Add to Pantry (${checkedCount})`}
                            </button>
                            <button
                                onClick={handleClearChecked}
                                disabled={actionLoading.clearChecked}
                                className="flex items-center gap-2 bg-rose-100 text-rose-800 border border-rose-200 hover:bg-rose-200 px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {actionLoading.clearChecked ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                                {actionLoading.clearChecked ? 'Clearing...' : 'Clear Checked'}
                            </button>
                        </>
                    )}
                    {totalCount > 0 && (
                        <button
                            onClick={handleClearAll}
                            disabled={actionLoading.clearAll}
                            className="flex items-center gap-2 bg-red-500 hover:bg-red-600 text-white px-4 py-2.5 rounded-lg font-medium transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                            {actionLoading.clearAll ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Trash2 className="w-5 h-5" />}
                            {actionLoading.clearAll ? 'Clearing...' : 'Clear All'}
                        </button>
                    )}
                </div>

                {/* Shopping List */}
                {totalCount > 0 ? (
                    <div className="space-y-6">
                        {Object.entries(groupedItems).map(([groupName, groupItems]) => (
                            <div key={groupName} className="bg-white rounded-xl border border-gray-200 overflow-hidden">
                                <div className="bg-gradient-to-r from-orange-50 to-amber-50 px-6 py-3 border-b border-orange-100">
                                    <h2 className="font-bold text-lg text-orange-900 tracking-tight">{groupName}</h2>
                                </div>
                                <div className="divide-y divide-gray-100">
                                    {groupItems.map(item => (
                                        <ShoppingListItem
                                            key={item.id}
                                            item={item}
                                            onToggle={handleToggleChecked}
                                            onDelete={handleDeleteItem}
                                            deleting={actionLoading.deletingItemId === item.id}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                        <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                        <p className="text-gray-500 mb-4">Your shopping list is empty</p>
                        <button
                            onClick={() => setShowAddModal(true)}
                            className="inline-flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-lg font-medium transition-colors"
                        >
                            <Plus className="w-5 h-5" />
                            Add First Item
                        </button>
                    </div>
                )}
            </div>

            {/* Add Item Modal */}
            {showAddModal && (
                <AddItemModal
                    onClose={() => setShowAddModal(false)}
                    onSuccess={() => {
                        fetchShoppingList();
                        setShowAddModal(false);
                    }}
                />
            )}

            <ConfirmDialog
                isOpen={confirmDialog.isOpen}
                title={confirmDialog.title}
                message={confirmDialog.message}
                confirmText="OK"
                cancelText="Cancel"
                variant={confirmDialog.variant}
                loading={actionLoading.confirming}
                onConfirm={handleConfirmDialog}
                onClose={closeConfirmDialog}
            />
        </div>
    );
};

const ShoppingListItem = ({ item, onToggle, onDelete, deleting }) => {
    return (
        <div className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors group">
            <button onClick={() => onToggle(item.id)} className="shrink-0">
                <div className={`w-6 h-6 rounded border-2 flex items-center justify-center transition-all ${item.is_checked
                    ? 'bg-orange-500 border-orange-500'
                    : 'border-gray-300 hover:border-orange-500'
                    }`}>
                    {item.is_checked && <Check className="w-4 h-4 text-white" />}
                </div>
            </button>

            <div className="flex-1 min-w-0">
                <p className={`font-medium ${item.is_checked ? 'line-through text-gray-400' : 'text-gray-900'}`}>
                    {item.ingredient_name}
                </p>
                <p className={`text-sm ${item.is_checked ? 'text-gray-400' : 'text-gray-600'}`}>
                    {item.quantity} {item.unit}
                    {item.from_meal_plan && (
                        <span className="ml-2 text-xs text-orange-600">• From meal plan</span>
                    )}
                </p>
            </div>

            <button
                onClick={() => onDelete(item.id)}
                disabled={deleting}
                className="shrink-0 p-2.5 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {deleting ? <RefreshCw className="w-5 h-5 animate-spin" /> : <X className="w-5 h-5" />}
            </button>
        </div>
    );
};

const AddItemModal = ({ onClose, onSuccess }) => {
    const [formData, setFormData] = useState({
        ingredient_name: '',
        quantity: '',
        unit: 'pieces',
        category: 'Other'
    });
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await api.post('/shopping-list', {
                ...formData,
                quantity: parseFloat(formData.quantity)
            });
            toast.success('Item added to shopping list');
            onSuccess();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to add item');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl max-w-md w-full p-6">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-gray-900">Add Item</h2>
                    <button onClick={onClose} className="text-gray-600 hover:text-red-600">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Item Name</label>
                        <input
                            type="text"
                            value={formData.ingredient_name}
                            onChange={(e) => setFormData({ ...formData, ingredient_name: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                            required
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Quantity</label>
                            <input
                                type="number"
                                step="0.01"
                                value={formData.quantity}
                                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-2">Unit</label>
                            <select
                                value={formData.unit}
                                onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                            >
                                <option value="pieces">Pieces</option>
                                <option value="kg">Kilograms</option>
                                <option value="g">Grams</option>
                                <option value="l">Liters</option>
                                <option value="ml">Milliliters</option>
                                <option value="cups">Cups</option>
                                <option value="tbsp">Tablespoons</option>
                                <option value="tsp">Teaspoons</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">Category</label>
                        <select
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>{cat}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium transition-colors disabled:opacity-50"
                        >
                            {loading ? 'Adding...' : 'Add Item'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ShoppingList;
