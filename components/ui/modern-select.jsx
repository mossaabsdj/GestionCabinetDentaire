"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

// Radix Select n'accepte pas "" comme valeur d'item : on la remplace par une sentinelle.
const EMPTY = "__empty__";

const toKey = (v) => (v === "" || v === null || v === undefined ? EMPTY : String(v));

function textOf(node) {
  if (node === null || node === undefined || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement(node)) return textOf(node.props.children);
  return "";
}

// Aplatit les <option> (y compris dans des fragments, tableaux et <optgroup>)
function collectOptions(children, out = []) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    if (child.type === "option") {
      const { value, children: label, disabled } = child.props;
      const text = textOf(label);
      out.push({
        key: toKey(value !== undefined ? value : text),
        label,
        text,
        disabled: !!disabled,
      });
    } else if (child.type === React.Fragment || child.type === "optgroup") {
      collectOptions(child.props.children, out);
    }
  });
  return out;
}

/**
 * Remplacement direct de <select> natif avec un menu déroulant moderne.
 * Accepte les mêmes props usuelles : value, onChange(e), name, disabled, className, children <option>.
 */
export function NativeSelect({
  value,
  defaultValue,
  onChange,
  name,
  id,
  disabled,
  required,
  className,
  children,
  placeholder,
  contentClassName,
}) {
  const options = React.useMemo(() => {
    const seen = new Set();
    return collectOptions(children).filter((o) =>
      seen.has(o.key) ? false : (seen.add(o.key), true)
    );
  }, [children]);
  const emptyOption = options.find((o) => o.key === EMPTY);

  const controlled = value !== undefined;
  const currentKey = controlled
    ? toKey(value)
    : defaultValue !== undefined
    ? toKey(defaultValue)
    : undefined;

  const handleChange = (key) => {
    const v = key === EMPTY ? "" : key;
    onChange?.({
      target: { value: v, name },
      currentTarget: { value: v, name },
      preventDefault() {},
      stopPropagation() {},
    });
  };

  const isEmpty = currentKey === undefined || currentKey === EMPTY;
  // Sans <option value=""> : passer "" à Radix pour afficher le placeholder
  const radixKey = currentKey === EMPTY && !emptyOption ? "" : currentKey;

  return (
    <Select
      value={controlled ? radixKey : undefined}
      defaultValue={controlled ? undefined : radixKey}
      onValueChange={handleChange}
      disabled={disabled}
      required={required}
      name={name}
    >
      <SelectTrigger
        id={id}
        title={options.find((o) => o.key === currentKey)?.text || undefined}
        className={cn(
          "h-auto min-h-10",
          className,
          isEmpty && "text-slate-400"
        )}
      >
        <SelectValue
          placeholder={placeholder ?? emptyOption?.text ?? "Sélectionner..."}
        />
      </SelectTrigger>
      <SelectContent
        className={cn(
          // même largeur que le champ : les libellés longs passent à la ligne
          "w-[var(--radix-select-trigger-width)] max-w-[95vw]",
          contentClassName
        )}
      >
        {options.map((o) => (
          <SelectItem
            key={o.key}
            value={o.key}
            disabled={o.disabled}
            textValue={o.text}
            className={cn(o.key === EMPTY && "text-slate-400 italic")}
          >
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default NativeSelect;
