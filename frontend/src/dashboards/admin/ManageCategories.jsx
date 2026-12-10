import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2, Plus } from 'lucide-react';
import { categoryService } from '../../services/categoryService';
import Button from '../../components/common/Button';
import { getErrorMessage } from '../../utils/helpers';

const ManageCategories = () => {
  const [categories, setCategories] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const loadCategories = async () => {
    try {
      const res = await categoryService.getCategories({ includeInactive: true });
      setCategories(res.categories || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    try {
      await categoryService.createCategory({ name, description });
      toast.success('Category created');
      setName('');
      setDescription('');
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    try {
      await categoryService.deleteCategory(id);
      toast.success('Category deleted');
      loadCategories();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-900">Manage Categories</h1>

      <form onSubmit={handleAdd} className="card-surface flex flex-wrap gap-3 p-5">
        <input
          type="text"
          required
          placeholder="Category Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="input-field flex-1 min-w-[180px]"
        />
        <input
          type="text"
          placeholder="Short description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="input-field flex-[2] min-w-[220px]"
        />
        <Button type="submit" size="sm">
          <Plus className="h-4 w-4" /> Add
        </Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map((c) => (
          <div key={c._id} className="card-surface flex items-start justify-between gap-3 p-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{c.name}</h3>
              <p className="mt-1 text-xs text-slate-500">{c.description}</p>
            </div>
            <button
              onClick={() => handleDelete(c._id)}
              className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ManageCategories;
