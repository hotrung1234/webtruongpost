import React from 'react';
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export interface GroupItem {
  id: string;
  url: string;
  selected?: boolean;
}

interface GroupManagerProps {
  groups: GroupItem[];
  setGroups: (groups: GroupItem[]) => void;
  loading: boolean;
}

const GroupManager: React.FC<GroupManagerProps> = ({ groups, setGroups, loading }) => {
  const selectedGroup = groups.find(g => g.selected) || groups[0];

  const handleUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUrl = e.target.value;
    const newGroups = groups.map(g =>
      g.id === selectedGroup.id ? { ...g, url: newUrl } : g
    );
    setGroups(newGroups);
  };

  return (
    <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
      <CardHeader>
        <CardTitle className="text-white">Facebook Group</CardTitle>
        <CardDescription className="text-slate-400">
          Enter the URL of the Facebook group you want to scrape.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Input
          type="url"
          placeholder="https://facebook.com/groups/..."
          value={selectedGroup?.url || ''}
          onChange={handleUrlChange}
          className="bg-slate-700 border-slate-600 text-white"
          disabled={loading}
        />
      </CardContent>
    </Card>
  );
};

export default GroupManager;
