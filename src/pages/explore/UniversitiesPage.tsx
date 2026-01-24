import { useState } from "react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { useUniversities } from "@/hooks/useUniversities";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion } from "framer-motion";
import { Search, ExternalLink, Filter, MapPin, DollarSign, GraduationCap } from "lucide-react";

export default function UniversitiesPage() {
  const [search, setSearch] = useState("");
  const [country, setCountry] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("ranking");
  
  const { data: universities, isLoading } = useUniversities({ 
    country: country || undefined 
  });

  const filteredUniversities = universities
    ?.filter((uni) =>
      uni.name.toLowerCase().includes(search.toLowerCase()) ||
      uni.city?.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) => {
      if (sortBy === "ranking") return (a.ranking || 999) - (b.ranking || 999);
      if (sortBy === "tuition") return (a.tuition_usd || 0) - (b.tuition_usd || 0);
      if (sortBy === "acceptance") return (b.acceptance_rate || 0) - (a.acceptance_rate || 0);
      return 0;
    });

  const countries = [...new Set(universities?.map((u) => u.country))].sort();

  return (
    <SidebarLayout>
      <div className="p-6 max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Universities</h1>
          <p className="text-muted-foreground">Explore top universities worldwide</p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-4 mb-6">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search universities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={country} onValueChange={(v) => setCountry(v === "all" ? "" : v)}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="All Countries" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Countries</SelectItem>
              {countries.filter(Boolean).map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ranking">By Ranking</SelectItem>
              <SelectItem value="tuition">By Tuition (Low to High)</SelectItem>
              <SelectItem value="acceptance">By Acceptance Rate</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Results count */}
        <p className="text-sm text-muted-foreground mb-4">
          {filteredUniversities?.length || 0} universities found
        </p>

        {isLoading ? (
          <div className="text-center py-12">Loading...</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUniversities?.map((uni, i) => (
              <motion.div
                key={uni.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
              >
                <Card className="h-full hover:shadow-lg transition-all hover:border-primary/50 group">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <CardTitle className="text-lg leading-tight">{uni.name}</CardTitle>
                      {uni.ranking && (
                        <Badge variant="secondary" className="shrink-0">
                          #{uni.ranking}
                        </Badge>
                      )}
                    </div>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      {uni.city}, {uni.country}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Popular fields */}
                    <div className="flex flex-wrap gap-1">
                      {uni.popular_fields?.slice(0, 3).map((f) => (
                        <Badge key={f} variant="outline" className="text-xs">
                          {f}
                        </Badge>
                      ))}
                    </div>

                    {/* Stats grid */}
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {uni.sat_min && (
                        <div className="flex items-center gap-1">
                          <GraduationCap className="h-3 w-3 text-muted-foreground" />
                          <span className="text-muted-foreground">SAT:</span> {uni.sat_min}+
                        </div>
                      )}
                      {uni.ielts_min && (
                        <div>
                          <span className="text-muted-foreground">IELTS:</span> {uni.ielts_min}+
                        </div>
                      )}
                      {uni.acceptance_rate && (
                        <div>
                          <span className="text-muted-foreground">Accept:</span> {uni.acceptance_rate}%
                        </div>
                      )}
                      {uni.tuition_usd && (
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3 text-muted-foreground" />
                          ${uni.tuition_usd.toLocaleString()}
                        </div>
                      )}
                    </div>

                    {/* Action */}
                    {uni.website && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="w-full opacity-0 group-hover:opacity-100 transition-opacity"
                        asChild
                      >
                        <a href={uni.website} target="_blank" rel="noopener noreferrer">
                          Visit Website <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </SidebarLayout>
  );
}
