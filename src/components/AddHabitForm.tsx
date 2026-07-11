"use client";

import { useRef } from "react";
import { addHabit } from "@/lib/actions";

export function AddHabitForm() {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form
      ref={formRef}
      className="add-form"
      action={async (formData) => {
        await addHabit(formData);
        formRef.current?.reset();
      }}
    >
      <input
        type="text"
        name="name"
        placeholder="Add a habit, e.g. Learning block"
        required
        maxLength={120}
      />
      <select name="category" defaultValue="Work">
        <option value="Work">Work</option>
        <option value="Home & wellbeing">Home &amp; wellbeing</option>
      </select>
      <button type="submit" className="btn-primary">
        Add
      </button>
    </form>
  );
}
